// Nested rows read through raw SQL: one declaration per tree, from which `sql.ts` builds the statement and
// `cardRow` maps its JSON back to Zero's rows, so the two cannot drift.
import { json, toStoredRow, toZeroRow } from '#powersync/rows'
import { zeroShapes } from '#powersync/schema'

// The related rows `toRouteListItem` reads, already in Zero's camelCase shape, over a route aliased `r`. `json()`
// keeps a nested object an object: a subquery's result otherwise arrives as a string.
export const ROUTE_TAGS = `(select json_group_array(json_object('tagFk', t.tag_fk) order by t.tag_fk)
      from routes_to_tags t where t.route_fk = r.nid)`
export const ROUTE_FIRST_ASCENTS = `(select json_group_array(json_object('firstAscensionist', json((select json_object('name', fa.name, 'userFk', fa.user_fk)
        from first_ascensionists fa where fa.nid = rf.first_ascensionist_fk))) order by rf.nid)
      from routes_to_first_ascensionists rf where rf.route_fk = r.nid)`
export const ROUTE_TOPO_ROUTES = `(select json_group_array(json_object('path', tr.path, 'topo', json((select json_object('file',
        json((select json_object('height', f.height, 'path', f.path, 'width', f.width) from files f where f.id = tp.file_fk)))
        from topos tp where tp.nid = tr.topo_fk))) order by tr.nid)
      from topo_routes tr where tr.route_fk = r.nid)`

/** A related row (or list, with `many`) under Zero's relation name, or a text list a fragment builds. */
export type CardNode =
  | {
      /** A fixed alias, for fragments that read it; otherwise one is made up. */
      alias?: string
      key: string
      /** The order of a list, over `{a}`. */
      many?: string
      nested?: CardNode[]
      /** How a row joins its parent: `{a}` is the row, `{p}` the parent. */
      on: string
      table: keyof typeof zeroShapes
    }
  | { key: string; text: string }

const user = (key: string, fk: string): CardNode => ({ key, on: `{a}.nid = {p}.${fk}`, table: 'users' })
const plainArea = (key: string, fk: string): CardNode => ({ key, on: `{a}.nid = {p}.${fk}`, table: 'areas' })
const area = (key: string, fk: string): CardNode => ({
  ...plainArea(key, fk),
  nested: [plainArea('parent', 'parent_fk')],
})
const block = (key: string, fk: string): CardNode => ({
  key,
  nested: [
    plainArea('area', 'area_fk'),
    { key: 'geolocation', on: '{a}.nid = {p}.geolocation_fk', table: 'geolocations' },
    {
      key: 'topos',
      many: '{a}.nid',
      nested: [{ key: 'file', on: '{a}.id = {p}.file_fk', table: 'files' }],
      on: '{a}.block_fk = {p}.nid',
      table: 'topos',
    },
  ],
  on: `{a}.nid = {p}.${fk}`,
  table: 'blocks',
})
// Aliased `r`, as the route fragments read it: a route never nests another.
const route = (key: string, fk: string): CardNode => ({
  alias: 'r',
  key,
  nested: [
    { key: 'block', nested: [plainArea('area', 'area_fk')], on: '{a}.nid = {p}.block_fk', table: 'blocks' },
    { key: 'firstAscents', text: ROUTE_FIRST_ASCENTS },
    { key: 'tags', text: ROUTE_TAGS },
    { key: 'topoRoutes', text: ROUTE_TOPO_ROUTES },
  ],
  on: `{a}.nid = {p}.${fk}`,
  table: 'routes',
})
const bunnyStream: CardNode = { key: 'bunnyStream', on: '{a}.id = {p}.bunny_stream_fk', table: 'bunny_streams' }
const ascent = (key: string, fk: string, more: CardNode[] = []): CardNode => ({
  key,
  nested: [user('author', 'created_by'), route('route', 'route_fk'), ...more],
  on: `{a}.nid = {p}.${fk}`,
  table: 'ascents',
})

// `relatedFileTree`: a file borrows its parent's row, so the parents come whole.
const file = (key: string, fk: string): CardNode => ({
  key,
  nested: [
    area('area', 'area_fk'),
    ascent('ascent', 'ascent_fk'),
    user('author', 'created_by'),
    block('block', 'block_fk'),
    bunnyStream,
    route('route', 'route_fk'),
  ],
  on: `{a}.id = {p}.${fk}`,
  table: 'files',
})

/** `listNotifications`' row, over a notification aliased `n`: an ascent's files are not read, as on the server. */
export const NOTIFICATION_ROW: Exclude<CardNode, { text: string }> = {
  alias: 'n',
  key: 'row',
  nested: [
    user('actor', 'actor_fk'),
    area('area', 'area_fk'),
    ascent('ascent', 'ascent_fk'),
    block('block', 'block_fk'),
    route('route', 'route_fk'),
    file('file', 'file_fk'),
    user('subject', 'subject_fk'),
  ],
  on: '',
  table: 'notifications',
}

/** `listEvents`' card, as `withObject` relates it, over an event aliased `e`. */
export const EVENT_CARD: Exclude<CardNode, { text: string }> = {
  alias: 'e',
  key: 'card',
  nested: [
    user('actor', 'actor_fk'),
    area('area', 'area_fk'),
    ascent('ascent', 'ascent_fk', [
      {
        key: 'files',
        many: '{a}.id',
        nested: [user('author', 'created_by'), bunnyStream],
        on: '{a}.ascent_fk = {p}.nid',
        table: 'files',
      },
    ]),
    block('block', 'block_fk'),
    { key: 'changes', many: '{a}.nid', on: '{a}.event_fk = {p}.nid', table: 'changes' },
    file('file', 'file_fk'),
    // The emoji half only, live and on the event itself.
    {
      key: 'reactions',
      many: '{a}.created_at, {a}.nid',
      nested: [user('user', 'user_fk')],
      on: "{a}.event_fk = {p}.nid and {a}.type = 'emoji' and {a}.parent_fk is null and {a}.deleted_at is null",
      table: 'reactions',
    },
    route('route', 'route_fk'),
    user('subject', 'subject_fk'),
  ],
  on: '',
  table: 'events',
}

const author = user('user', 'user_fk')
const live = (nested: CardNode[]): CardNode => ({
  key: 'children',
  many: '{a}.created_at, {a}.nid',
  nested,
  on: '{a}.parent_fk = {p}.nid and {a}.deleted_at is null',
  table: 'reactions',
})

/** A root comment as `listComments` relates it, over a reaction aliased `r`. */
export const COMMENT: Exclude<CardNode, { text: string }> = {
  alias: 'r',
  key: 'comment',
  nested: [author, live([author, live([author])])],
  on: '',
  table: 'reactions',
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- a nested synced row, shaped by the statement
type Synced = Record<string, any>

/** A node's JSON, as Zero relates it: each level through `toZeroRow`, a missing row `undefined`, a list `[]`. */
export function cardRow(node: Exclude<CardNode, { text: string }>, raw: Synced): Record<string, unknown> {
  const out: Record<string, unknown> = toZeroRow(node.table, raw)
  for (const child of node.nested ?? []) {
    const value = raw[child.key]
    if ('text' in child) out[child.key] = json(value) ?? []
    else if (child.many != null) out[child.key] = ((value ?? []) as Synced[]).map((row) => cardRow(child, row))
    else out[child.key] = value == null ? undefined : cardRow(child, value)
  }
  return out
}

/** The JSON object of a node's row, aliased `alias`: its synced columns, then its relations. */
export function cardSql(node: CardNode, alias: string, aliases = { next: 0 }): string {
  if ('text' in node) return node.text
  const pairs = zeroShapes[node.table].map(([, from]) => `'${from}', ${alias}."${from}"`)
  for (const child of node.nested ?? []) {
    pairs.push(`'${child.key}', ${'text' in child ? child.text : relation(child, alias, aliases)}`)
  }
  return `json_object(${pairs.join(', ')})`
}

/** The reverse of {@link cardRow}: a server's row as the card a device reads, a missing row `null`, a text list as text. */
export function storedCard(node: Exclude<CardNode, { text: string }>, row: Synced): Record<string, unknown> {
  const out = toStoredRow(node.table, row)
  for (const child of node.nested ?? []) {
    const value = row[child.key]
    if ('text' in child) out[child.key] = JSON.stringify(value ?? [])
    else if (child.many != null) out[child.key] = ((value ?? []) as Synced[]).map((item) => storedCard(child, item))
    else out[child.key] = value == null ? null : storedCard(child, value)
  }
  return out
}

function relation(node: Exclude<CardNode, { text: string }>, parent: string, aliases: { next: number }): string {
  const a = node.alias ?? `n${++aliases.next}`
  const on = node.on.replaceAll('{a}', a).replaceAll('{p}', parent)
  const row = cardSql(node, a, aliases)
  return node.many == null
    ? `json((select ${row} from ${node.table} ${a} where ${on}))`
    : `json((select json_group_array(json(${row}) order by ${node.many.replaceAll('{a}', a)}) from ${node.table} ${a} where ${on}))`
}
