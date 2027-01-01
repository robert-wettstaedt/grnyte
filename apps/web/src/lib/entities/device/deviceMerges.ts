import { areaToken } from '@grnyte/shared/entities/guidebook/area/areaIds'
import { refreshDeviceAreaType, removeOnDevice } from '@grnyte/shared/queue/deviceRemoval'
import { rowWhere } from '@grnyte/shared/queue/queue'
import type { Transaction } from '@powersync/web'
import { resolved } from '../guidebook/merge/model/fields'
import { liveBlocksIn, rechain, recountGrades, renumber } from './deviceMoves'

// A merge's optimistic write, as each `plan*Merge` and `repoint*Merge` writes it; `deviceMerges.server.test.ts`
// holds each to its handler. Explicit per kind: `FOREIGN_KEYS` is server-only and its generic repoint has no dedupe.

type Ids = { sourceId: number | string; survivorId: number | string }
type Kind = 'areas' | 'blocks' | 'routes'
type Row = Record<string, unknown> & { created_by: null | number; id: string; name: null | string; nid: number }

const OWN_VERBS = `('create', 'update', 'delete')`
const NOTIFICATION_KEY = [
  'user_fk',
  'source_type',
  'actor_fk',
  'region_fk',
  'event_fk',
  'area_fk',
  'ascent_fk',
  'block_fk',
  'file_fk',
  'route_fk',
  'subject_fk',
  'decision_fk',
  'object_ref',
]
const FK: Record<Kind, string> = { areas: 'area_fk', blocks: 'block_fk', routes: 'route_fk' }
const REPORT_TYPE: Record<Kind, string> = { areas: 'area', blocks: 'block', routes: 'route' }
const REWRITTEN = [
  ['areas', 'description'],
  ['blocks', 'description'],
  ['routes', 'description'],
  ['ascents', 'notes'],
  ['reactions', 'body'],
] as const

const snake = (key: string) => key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)

async function pair<R extends Row>(tx: Transaction, table: Kind, { sourceId, survivorId }: Ids) {
  const find = (id: number | string) => {
    const [where, value] = rowWhere(id)
    return tx.getOptional<R>(`select * from ${table} where ${where}`, [value])
  }
  const [source, survivor] = [await find(sourceId), await find(survivorId)]
  return source == null || survivor == null ? null : { source, survivor }
}

/** The survivor's chosen and filled fields, as `resolved` on the server; marked until uploaded. */
async function patchSurvivor(
  tx: Transaction,
  table: Kind,
  { source, survivor }: { source: Row; survivor: Row },
  values: Record<string, unknown>,
  keys: readonly string[],
) {
  const fields = (row: Row) => Object.fromEntries(keys.map((key) => [key, row[snake(key)]]))
  const patch = resolved(fields(survivor), fields(source), keys, values)
  const set = Object.keys(patch)
  await tx.execute(
    `update ${table} set ${[...set.map((key) => `${snake(key)} = ?`), 'pending = 1'].join(', ')} where nid = ?`,
    [...set.map((key) => patch[key]), survivor.nid],
  )
  return { ...survivor, ...Object.fromEntries(set.map((key) => [snake(key), patch[key]])) } as Row
}

/** As the server's `recalcUserGradeAndRating`: each climber's latest vote and the route's own, averaged. */
async function recountVotes(tx: Transaction, route: number) {
  const vote = (column: string) => `(select cast(round(avg(v)) as integer) from (
      select ${column} as v from (
        select ${column}, row_number() over (partition by created_by order by date_time desc, nid desc) as n
        from ascents where route_fk = ?1 and ${column} is not null and deleted_at is null) where n = 1
      union all select ${column} from routes where nid = ?1 and ${column} is not null))`
  await tx.execute(
    `update routes set user_grade_fk = ${vote('grade_fk')}, user_rating = ${vote('rating')} where nid = ?1`,
    [route],
  )
}

/** As the server's `repoint`: with a `key`, a source row whose key the survivor already holds goes first. */
async function repoint(
  tx: Transaction,
  table: string,
  column: string,
  source: number,
  survivor: number,
  { key = [], where = '' }: { key?: string[]; where?: string } = {},
) {
  const extra = where === '' ? '' : ` and ${where}`
  if (key.length > 0) {
    const same = key.map((k) => `v.${k} is s.${k}`).join(' and ')
    await tx.execute(
      `delete from ${table} where id in (select s.id from ${table} s where s.${column} = ?${extra}
       and exists (select 1 from ${table} v where v.${column} = ? and ${same}))`,
      [source, survivor],
    )
  }
  await tx.execute(
    `update ${table} set ${column} = ? where id in (select s.id from ${table} s where s.${column} = ?${extra})`,
    [survivor, source],
  )
}

/** As `repointLevel`: shared rows, reports, then markdown references. */
async function repointLevel(tx: Transaction, kind: Kind, source: Row, survivor: Row) {
  const fk = FK[kind]
  await repoint(tx, 'favorites', fk, source.nid, survivor.nid, { key: ['user_fk'] })
  await repoint(tx, 'events', fk, source.nid, survivor.nid, { where: `s.verb not in ${OWN_VERBS}` })
  await repoint(tx, 'changes', fk, source.nid, survivor.nid, {
    where: `not exists (select 1 from events e where e.nid = s.event_fk and e.verb in ${OWN_VERBS})`,
  })
  await repoint(tx, 'notifications', fk, source.nid, survivor.nid, {
    key: NOTIFICATION_KEY.filter((k) => k !== fk),
  })
  const onSource = `object_type = '${REPORT_TYPE[kind]}' and object_id = ?`
  await tx.execute(
    `delete from content_reports where ${onSource} and reporter_fk in
     (select reporter_fk from content_reports where object_type = ? and object_id = ?)`,
    [source.id, REPORT_TYPE[kind], survivor.id],
  )
  await tx.execute(`update content_reports set author_fk = ?, object_id = ?, object_name = ? where ${onSource}`, [
    survivor.created_by,
    survivor.id,
    survivor.name,
    source.id,
  ])
  // shortcut: case-sensitive where the server's is not; references are written lower-case.
  const [from, to] = [`!${kind}:${source.id}!`, `!${kind}:${survivor.id}!`]
  for (const [table, column] of REWRITTEN) {
    await tx.execute(`update ${table} set ${column} = replace(${column}, ?1, ?2) where instr(${column}, ?1) > 0`, [
      from,
      to,
    ])
  }
}

const ROUTE_FIELDS = ['description', 'firstAscentYear', 'gradeFk', 'name', 'rating']

type AreaRow = Row & { parent_fk: null | number }

type BlockMerge = Ids & {
  values: Record<string, unknown> & { geolocationFk?: number; geolocationFrom?: 'source' | 'survivor' }
}

type BlockRow = Row & { area_fk: number; geolocation_fk: null | number }
type RouteMerge = Ids & { values: Record<string, unknown> }

export async function mergeAreasOnDevice(
  tx: Transaction,
  { values, ...ids }: Ids & { values: Record<string, unknown> },
) {
  const found = await pair<AreaRow>(tx, 'areas', ids)
  if (found == null) return
  const { source } = found
  const survivor = await patchSurvivor(tx, 'areas', found, values, ['description', 'name'])
  const [from, to] = [source.nid, survivor.nid]
  const order = [...(await liveBlocksIn(tx, to)), ...(await liveBlocksIn(tx, from))]
  await tx.execute('update areas set parent_fk = ? where parent_fk = ?', [to, from])
  await tx.execute('update blocks set area_fk = ? where area_fk = ?', [to, from])
  await renumber(tx, order)
  await refreshDeviceAreaType(tx, to)
  const { type } = await tx.get<{ type: null | string }>('select type from areas where nid = ?', [to])
  if (type === 'sector') await tx.execute('update geolocations set area_fk = ? where area_fk = ?', [to, from])
  await rechain(tx, 'instr(r.area_ids, ?) > 0 or instr(r.area_ids, ?) > 0', [areaToken(from), areaToken(to)])
  await repoint(tx, 'files', 'area_fk', from, to)
  await repointLevel(tx, 'areas', source, survivor)
  await removeOnDevice(tx, 'areas', source.id)
}

export async function mergeBlocksOnDevice(
  tx: Transaction,
  { values: { geolocationFk, geolocationFrom, ...values }, ...ids }: BlockMerge,
) {
  const found = await pair<BlockRow>(tx, 'blocks', ids)
  if (found == null) return
  const { source } = found
  const chosen = geolocationFrom == null ? geolocationFk : found[geolocationFrom].geolocation_fk
  const survivor = (await patchSurvivor(tx, 'blocks', found, values, ['description', 'name'])) as BlockRow
  const [from, to] = [source.nid, survivor.nid]
  const pin = chosen ?? survivor.geolocation_fk ?? source.geolocation_fk
  const removeGeolocation = async (block: number, geolocation: number) => {
    await tx.execute('update blocks set geolocation_fk = null where nid = ?', [block])
    await tx.execute('delete from geolocations where nid = ?', [geolocation])
  }
  if (source.geolocation_fk != null && source.geolocation_fk !== pin)
    await removeGeolocation(from, source.geolocation_fk)
  if (pin !== survivor.geolocation_fk) {
    await tx.execute('update blocks set geolocation_fk = null where nid = ?', [from])
    if (survivor.geolocation_fk != null) await removeGeolocation(to, survivor.geolocation_fk)
    if (pin != null) await tx.execute('update geolocations set block_fk = ? where nid = ?', [to, pin])
    await tx.execute('update blocks set geolocation_fk = ? where nid = ?', [pin, to])
  }
  await tx.execute('update routes set block_fk = ? where block_fk = ?', [to, from])
  if (survivor.area_fk !== source.area_fk) await rechain(tx, 'r.block_fk = ?', [to])
  await repoint(tx, 'topos', 'block_fk', from, to)
  await repoint(tx, 'files', 'block_fk', from, to)
  await repointLevel(tx, 'blocks', source, survivor)
  await removeOnDevice(tx, 'blocks', source.id)
  await renumber(tx, await liveBlocksIn(tx, source.area_fk))
  await recountGrades(tx, [to])
}

export async function mergeRoutesOnDevice(tx: Transaction, args: RouteMerge) {
  const found = await pair<Row & { block_fk: number; external_resources_fk: null | number }>(tx, 'routes', args)
  if (found == null) return
  const { source } = found
  const survivor = await patchSurvivor(tx, 'routes', found, args.values, ROUTE_FIELDS)
  const [from, to] = [source.nid, survivor.nid]
  await tx.execute(
    `delete from topo_routes where route_fk = ? and topo_fk in (select nid from topos where block_fk is not ?)`,
    [from, survivor.block_fk],
  )
  await repoint(tx, 'topo_routes', 'route_fk', from, to, { key: ['topo_fk'] })
  await repoint(tx, 'ascents', 'route_fk', from, to)
  await repoint(tx, 'files', 'route_fk', from, to)
  // Its id is `route_fk-tag_fk` (sync-config.yaml), so a moved tag is a new row.
  await tx.execute(
    `insert into routes_to_tags (id, region_fk, route_fk, tag_fk)
     select cast(?1 as integer) || '-' || s.tag_fk, s.region_fk, ?1, s.tag_fk from routes_to_tags s
     where s.route_fk = ?2 and not exists (select 1 from routes_to_tags v where v.route_fk = ?1 and v.tag_fk = s.tag_fk)`,
    [to, from],
  )
  await tx.execute('delete from routes_to_tags where route_fk = ?', [from])
  await repoint(tx, 'routes_to_first_ascensionists', 'route_fk', from, to, { key: ['first_ascensionist_fk'] })
  if (survivor.external_resources_fk == null && source.external_resources_fk != null) {
    await tx.execute('update routes set external_resources_fk = ? where nid = ?', [source.external_resources_fk, to])
  }
  await repointLevel(tx, 'routes', source, survivor)
  await recountVotes(tx, to)
  await removeOnDevice(tx, 'routes', source.id)
  await recountGrades(tx, [survivor.block_fk as number, source.block_fk])
}
