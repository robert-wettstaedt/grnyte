import type { EventObjectType, EventVerb } from '#entities/feed/event/object'
import type { MessageKey } from '#i18n/message/key'

/** The icons change lines use, by the web's icon names. */
export type ChangeIcon =
  | 'bookmark'
  | 'edit'
  | 'file-text'
  | 'folder-input'
  | 'history'
  | 'image'
  | 'info'
  | 'link'
  | 'map-pin'
  | 'merge'
  | 'parking'
  | 'pickaxe'
  | 'route'
  | 'star'
  | 'trending-up'
  | 'user'
  | 'users'
  | 'users-round'

/** Which of the eleven shapes a change line takes. Declared by the catalogue below. */
export type ChangeKind =
  'ascentType' | 'chips' | 'file' | 'grade' | 'location' | 'pair' | 'prose' | 'rating' | 'source' | 'tags' | 'topo'

/** Which formatter a `pair`'s two chips read through. `text` shows the value as stored. */
export type PairFormat = 'date' | 'humidity' | 'name' | 'role' | 'temperature' | 'text'

/** The verbs an `update` folds into (`joins` in the web's `event.server.ts`): the only ones change rows sit under. */
export const REFINABLE: ReadonlySet<EventVerb> = new Set<EventVerb>(['add', 'create', 'update'])

/**
 * The label, icon and change-line shape for one changed column.
 *
 * The shape is declared here rather than mapped somewhere else, so a column states how it
 * renders where it states what it is called. The web's `change.ts` reads this and needs no table of its
 * own; a shape it does not handle is a compile error rather than a silently plain-text row.
 */
export interface VerbField {
  /** Only on `location`: the pin was cleared rather than moved. The shared caption ladder
   *  would otherwise announce a removal as an update, and an approach path would be drawn to
   *  a parking spot nobody can park at any more. */
  cleared?: true
  /** Only on `pair`: which formatter the two chips read through. */
  format?: PairFormat
  icon: ChangeIcon
  kind: ChangeKind
  labelKey: MessageKey
  /** Only on `pair`: one value, no before, so it shows as one chip rather than "nothing to X". */
  single?: true
}

/**
 * The field metadata entries share, hoisted so `en` and `de` cannot drift per screen.
 *
 * Referenced from the entries below rather than keyed by column name. That key was a level
 * too coarse: it could not tell a location that was set from one that was cleared, and it
 * gave `role` one entry across every entity and change type that names that column.
 */
const FIELD = {
  dateTime: { format: 'date', icon: 'history', kind: 'pair', labelKey: 'events_fieldDateTime' },
  description: { icon: 'file-text', kind: 'prose', labelKey: 'events_fieldDescription' },
  file: { icon: 'image', kind: 'file', labelKey: 'events_fieldFile' },
  firstAscensionist: { format: 'text', icon: 'user', kind: 'pair', labelKey: 'events_fieldFirstAscensionist' },
  firstAscensionists: { icon: 'users', kind: 'chips', labelKey: 'events_fieldFirstAscensionists' },
  firstAscentYear: { format: 'text', icon: 'history', kind: 'pair', labelKey: 'events_fieldFirstAscentYear' },
  grade: { icon: 'trending-up', kind: 'grade', labelKey: 'events_fieldGrade' },
  humidity: { format: 'humidity', icon: 'info', kind: 'pair', labelKey: 'events_fieldHumidity' },
  location: { icon: 'map-pin', kind: 'location', labelKey: 'events_fieldLocation' },
  /** A cleared pin. See {@link VerbField.cleared}. */
  locationGone: { cleared: true, icon: 'map-pin', kind: 'location', labelKey: 'events_fieldLocation' },
  /** The duplicate's name, stored at the time: a retired row needs no lookup, and two rows of one name still differ. */
  mergedFrom: { format: 'name', icon: 'merge', kind: 'pair', labelKey: 'events_fieldMergedFrom', single: true },
  name: { format: 'text', icon: 'edit', kind: 'pair', labelKey: 'events_fieldName' },
  notes: { icon: 'file-text', kind: 'prose', labelKey: 'events_fieldNotes' },
  /** The old and new parent's display names, stored at the time of the move. */
  parent: { format: 'name', icon: 'folder-input', kind: 'pair', labelKey: 'events_fieldParent' },
  parkingLocation: { icon: 'parking', kind: 'location', labelKey: 'events_fieldParkingLocation' },
  parkingLocationGone: { cleared: true, icon: 'parking', kind: 'location', labelKey: 'events_fieldParkingLocation' },
  rating: { icon: 'star', kind: 'rating', labelKey: 'events_fieldRating' },
  /** The stored value is the `region_*` enum member, which is a database detail. Its own
   *  format so the chips read Admin, Maintainer and User like the member list does. */
  role: { format: 'role', icon: 'users-round', kind: 'pair', labelKey: 'events_fieldRole' },
  /** A video's origin URL. Its own kind because the stored value is a whole URL and a reader
   *  only wants the host it was reposted from. */
  source: { icon: 'link', kind: 'source', labelKey: 'events_fieldSource' },
  tags: { icon: 'bookmark', kind: 'tags', labelKey: 'events_fieldTags' },
  temperature: { format: 'temperature', icon: 'info', kind: 'pair', labelKey: 'events_fieldTemperature' },
  topo: { icon: 'route', kind: 'topo', labelKey: 'events_fieldTopo' },
  /** Its own kind, not a text pair: the stored member (`redpoint`) is neither localised nor
   *  what the rest of the app shows for it, and a card whose row already carries the glyph
   *  read "attempt to redpoint" in English under a German headline. */
  type: { icon: 'pickaxe', kind: 'ascentType', labelKey: 'events_fieldType' },
  username: { format: 'text', icon: 'user', kind: 'pair', labelKey: 'events_fieldUsername' },
} as const satisfies Record<string, VerbField>

/**
 * One entry in the catalogue: a triple the mutation layer writes, and everything the feed
 * decides from it. Only the triple half is spellable by a writer; the rest is presentation.
 */
export interface VerbEntry {
  /**
   * Whether this entry is the one for CLEARING the column rather than setting it.
   *
   * One entry needs it: a block's pin. Removing a pin is written as an update whose value went
   * away, not as its own verb, and "updated the location" on a block that no longer has one reads
   * as still pinned. Every other cleared column has a verb of its own.
   */
  cleared?: true
  /** The column that changed, on the entries that name one. */
  columnName?: string
  /**
   * How the expanded half renders this row's old/new pair. Absent means the row carries no
   * pair worth showing, which is a fact about the event and not about the column: a role
   * change has one, a member removal writes the same column and has none.
   */
  field?: VerbField
  /** The message key, written out so `tsc` checks it against the message catalogue. */
  key: MessageKey
  /**
   * Where the headline's `{name}` comes from, when it is not the hydrated subject.
   *
   * `stored` means the subject is not a hydratable ref at all: an invitation names an address
   * and the invitee has no `users` row, so `entityId` points at the inviter and hydrating it
   * would render "Jonas invited Jonas". `parent` means the row's own subject is never the
   * thing named: an upload points at a file whose name is a cuid.
   */
  names?: 'parent' | 'stored'
  objectType: EventObjectType
  /**
   * Whether the card renders an entity row for the subject at all.
   *
   * `none` is for the events whose subject is no longer there to link to. A removed member is
   * not in the region any more, so a row offering their profile is a dead end, and the row
   * would sit there pulsing for anyone whose member list no longer holds them. The headline
   * still names them, which is why this is not `names: 'stored'`: the entity is fetched, it
   * is not rendered.
   */
  row?: 'none'
  /** Which value carries the name once the subject is gone. */
  tombstone?: 'newValue' | 'oldValue'
  /** A new ascent scopes its entry by the ascent type rather than by a column. */
  value?: string
  verb: EventVerb
}

/**
 * Every `(objectType, verb, columnName)` an event can carry, read off the
 * `insertEvent` call sites, paired with everything the feed says
 * about it.
 *
 * The message keys are literals rather than a composed `event_${objectType}${capitalize(verb)}...`
 * string, and that is the point of the file: a composed key is a `string` all the way to the
 * screen, so a message that was never written (or was renamed, or dropped) only shows up as
 * its own key printed on a card. Spelled out, the same mistake is a type error, because
 * `MessageKey` is the union of the catalogue's keys.
 *
 * Add a row here when a writer starts producing a new triple. What guarantees a triple resolves is
 * `verbs.test.ts`, which feeds the whole catalogue back through the lookup, plus
 * the web's `cases/coverage.test.ts`, which reads every write site in the app and fails when one has no card.
 */
export const VERBS = [
  { key: 'events_areaCreated', objectType: 'area', tombstone: 'newValue', verb: 'create' },
  {
    columnName: 'description',
    field: FIELD.description,
    key: 'events_areaUpdatedDescription',
    objectType: 'area',
    verb: 'update',
  },
  {
    columnName: 'name',
    field: FIELD.name,
    key: 'events_areaUpdatedName',
    objectType: 'area',
    tombstone: 'newValue',
    verb: 'update',
  },
  {
    columnName: 'parking location',
    field: FIELD.parkingLocation,
    key: 'events_areaUpdatedParkingLocation',
    objectType: 'area',
    verb: 'add',
  },
  // The same sentence for the shape MIGRATED history carries. The live writer emits `add` with the
  // coordinates in metadata; the backfill mapped every `updated` row to the `update` verb whatever
  // its column was, so a pin set before the cutover arrives as an update with a change row. Both
  // are the same action to a reader, and without this the older one falls through to "made a
  // change", which is what this catalogue exists to prevent.
  {
    columnName: 'parking location',
    field: FIELD.parkingLocation,
    key: 'events_areaUpdatedParkingLocation',
    objectType: 'area',
    verb: 'update',
  },
  {
    columnName: 'parking location',
    field: FIELD.parkingLocationGone,
    key: 'events_areaDeletedParkingLocation',
    objectType: 'area',
    verb: 'remove',
  },
  { columnName: 'parent', field: FIELD.parent, key: 'events_areaUpdatedParent', objectType: 'area', verb: 'update' },
  {
    columnName: 'mergedFrom',
    field: FIELD.mergedFrom,
    key: 'events_areaUpdatedMergedFrom',
    objectType: 'area',
    verb: 'update',
  },
  { key: 'events_areaDeleted', objectType: 'area', tombstone: 'oldValue', verb: 'delete' },

  {
    key: 'events_blockCreated',
    objectType: 'block',
    tombstone: 'newValue',
    verb: 'create',
  },
  {
    columnName: 'description',
    field: FIELD.description,
    key: 'events_blockUpdatedDescription',
    objectType: 'block',
    verb: 'update',
  },
  {
    columnName: 'location',
    field: FIELD.location,
    key: 'events_blockUpdatedLocation',
    objectType: 'block',
    verb: 'update',
  },
  {
    cleared: true,
    columnName: 'location',
    field: FIELD.locationGone,
    key: 'events_blockDeletedLocation',
    objectType: 'block',
    verb: 'update',
  },
  // The same sentence for the shape migrated history carries. The backfill mapped a deleted row
  // WITH a column to `remove`, keeping the coordinates in metadata, so a pin cleared before the
  // cutover arrives as `block:remove:location` rather than as an update whose value went away.
  {
    columnName: 'location',
    field: FIELD.locationGone,
    key: 'events_blockDeletedLocation',
    objectType: 'block',
    verb: 'remove',
  },
  {
    columnName: 'name',
    field: FIELD.name,
    key: 'events_blockUpdatedName',
    objectType: 'block',
    tombstone: 'newValue',
    verb: 'update',
  },
  { columnName: 'topo', field: FIELD.topo, key: 'events_blockUpdatedTopo', objectType: 'block', verb: 'update' },
  // A pulled photo is its own sentence, the way a cleared pin is: "updated the topo" for a
  // deletion is true only in the sense that everything is an update.
  { columnName: 'topo', field: FIELD.topo, key: 'events_blockDeletedTopo', objectType: 'block', verb: 'remove' },
  { columnName: 'parent', field: FIELD.parent, key: 'events_blockUpdatedParent', objectType: 'block', verb: 'update' },
  // A block reorder: one row per moved block under the area's event, named after the area.
  { columnName: 'order', key: 'events_blockUpdatedOrder', names: 'parent', objectType: 'block', verb: 'update' },
  {
    columnName: 'mergedFrom',
    field: FIELD.mergedFrom,
    key: 'events_blockUpdatedMergedFrom',
    objectType: 'block',
    verb: 'update',
  },
  { key: 'events_blockDeleted', objectType: 'block', tombstone: 'oldValue', verb: 'delete' },

  { key: 'events_routeCreated', objectType: 'route', tombstone: 'newValue', verb: 'create' },
  {
    columnName: 'description',
    field: FIELD.description,
    key: 'events_routeUpdatedDescription',
    objectType: 'route',
    verb: 'update',
  },
  {
    columnName: 'firstAscensionists',
    field: FIELD.firstAscensionists,
    key: 'events_routeUpdatedFirstAscensionists',
    objectType: 'route',
    verb: 'update',
  },
  {
    columnName: 'firstAscentYear',
    field: FIELD.firstAscentYear,
    key: 'events_routeUpdatedFirstAscentYear',
    objectType: 'route',
    verb: 'update',
  },
  {
    columnName: 'gradeFk',
    field: FIELD.grade,
    key: 'events_routeUpdatedGradeFk',
    objectType: 'route',
    verb: 'update',
  },
  {
    columnName: 'name',
    field: FIELD.name,
    key: 'events_routeUpdatedName',
    objectType: 'route',
    tombstone: 'newValue',
    verb: 'update',
  },
  {
    columnName: 'rating',
    field: FIELD.rating,
    key: 'events_routeUpdatedRating',
    objectType: 'route',
    verb: 'update',
  },
  { columnName: 'tags', field: FIELD.tags, key: 'events_routeUpdatedTags', objectType: 'route', verb: 'update' },
  { columnName: 'parent', field: FIELD.parent, key: 'events_routeUpdatedParent', objectType: 'route', verb: 'update' },
  {
    columnName: 'mergedFrom',
    field: FIELD.mergedFrom,
    key: 'events_routeUpdatedMergedFrom',
    objectType: 'route',
    verb: 'update',
  },
  { key: 'events_routeDeleted', objectType: 'route', tombstone: 'oldValue', verb: 'delete' },

  // A new ascent's value column holds its ascent type, never a name, so no `tombstone`: a
  // deleted ascent's card says "an ascent" rather than borrowing "redpoint" as one.
  {
    key: 'events_ascentCreatedAttempt',
    objectType: 'ascent',
    value: 'attempt',
    verb: 'create',
  },
  {
    key: 'events_ascentCreatedFlash',
    objectType: 'ascent',
    value: 'flash',
    verb: 'create',
  },
  {
    key: 'events_ascentCreatedRedpoint',
    objectType: 'ascent',
    value: 'redpoint',
    verb: 'create',
  },
  {
    key: 'events_ascentCreatedRepeat',
    objectType: 'ascent',
    value: 'repeat',
    verb: 'create',
  },
  // An ascent's columns share one sentence: "edited the ascent of X" reads the same whether the
  // grade or the humidity moved, and the expanded half names the column anyway.
  {
    columnName: 'dateTime',
    field: FIELD.dateTime,
    key: 'events_ascentUpdated',
    objectType: 'ascent',
    verb: 'update',
  },
  { columnName: 'gradeFk', field: FIELD.grade, key: 'events_ascentUpdated', objectType: 'ascent', verb: 'update' },
  {
    columnName: 'humidity',
    field: FIELD.humidity,
    key: 'events_ascentUpdated',
    objectType: 'ascent',
    verb: 'update',
  },
  { columnName: 'notes', field: FIELD.notes, key: 'events_ascentUpdated', objectType: 'ascent', verb: 'update' },
  { columnName: 'rating', field: FIELD.rating, key: 'events_ascentUpdated', objectType: 'ascent', verb: 'update' },
  {
    columnName: 'temperature',
    field: FIELD.temperature,
    key: 'events_ascentUpdated',
    objectType: 'ascent',
    verb: 'update',
  },
  { columnName: 'type', field: FIELD.type, key: 'events_ascentUpdated', objectType: 'ascent', verb: 'update' },
  { key: 'events_ascentDeleted', objectType: 'ascent', verb: 'delete' },

  // Uploads point at the file and name what it was attached to as the parent; deletes are the
  // other way round, because by then the file is gone and only the parent is left to name.
  { key: 'events_fileUploaded', names: 'parent', objectType: 'file', verb: 'add' },
  // A source edit points at the file too, so the card can draw the clip it is about, and
  // borrows the same parent name: the file's own is a cuid either way.
  {
    columnName: 'source',
    field: FIELD.source,
    key: 'events_fileUpdatedSource',
    names: 'parent',
    objectType: 'file',
    verb: 'update',
  },
  {
    columnName: 'file',
    field: FIELD.file,
    key: 'events_areaDeletedFile',
    objectType: 'area',
    verb: 'remove',
  },
  {
    columnName: 'file',
    field: FIELD.file,
    key: 'events_ascentDeletedFile',
    objectType: 'ascent',
    verb: 'remove',
  },
  {
    columnName: 'file',
    field: FIELD.file,
    key: 'events_blockDeletedFile',
    objectType: 'block',
    verb: 'remove',
  },
  {
    columnName: 'file',
    field: FIELD.file,
    key: 'events_routeDeletedFile',
    objectType: 'route',
    verb: 'remove',
  },

  {
    columnName: 'first ascensionist',
    field: FIELD.firstAscensionist,
    key: 'events_userUpdatedFirstAscensionist',
    objectType: 'user',
    tombstone: 'newValue',
    verb: 'add',
  },
  // Migrated history again, for the same reason as the parking pin above: a claim made before the
  // cutover arrives as an `update` carrying the name in a change row rather than as an `add`
  // carrying it in metadata.
  {
    columnName: 'first ascensionist',
    field: FIELD.firstAscensionist,
    key: 'events_userUpdatedFirstAscensionist',
    objectType: 'user',
    tombstone: 'newValue',
    verb: 'update',
  },
  // The three invitation rows name an address the invitee has no account for, and point
  // `entityId` at the inviter. `names: 'stored'` is what keeps hydration off that person.
  // No `field` either: the headline already is the address, so a change line would repeat it.
  {
    columnName: 'invitation',
    key: 'events_userCreatedInvitation',
    names: 'stored',
    objectType: 'user',
    verb: 'invite',
  },
  {
    columnName: 'invitation',
    key: 'events_userUpdatedInvitation',
    names: 'stored',
    objectType: 'user',
    verb: 'accept',
  },
  {
    columnName: 'invitation',
    key: 'events_userDeletedInvitation',
    names: 'stored',
    objectType: 'user',
    verb: 'remove',
  },
  {
    columnName: 'role',
    field: FIELD.role,
    key: 'events_userUpdatedRole',
    objectType: 'user',
    tombstone: 'newValue',
    verb: 'update',
  },
  // No `field`: a removal stores no old/new pair; the shared-by-column registry would otherwise
  // give it one anyway, rendering "Role: maintainer to Not set" under "removed from the region".
  {
    columnName: 'role',
    key: 'events_userDeletedRole',
    objectType: 'user',
    row: 'none',
    tombstone: 'newValue',
    verb: 'remove',
  },
  // Leaving is its own event, kept apart from a role removal. No `tombstone`: the sentence names
  // only the actor, who is also the subject.
  { columnName: 'membership', key: 'events_userDeletedMembership', objectType: 'user', row: 'none', verb: 'leave' },
  {
    columnName: 'username',
    field: FIELD.username,
    key: 'events_userUpdatedUsername',
    objectType: 'user',
    tombstone: 'newValue',
    verb: 'update',
  },
] as const satisfies readonly VerbEntry[]

/**
 * The triples above without their presentation, for the drift guards and the wording catalogue.
 *
 * Widened first: only some `as const` members declare the presentation fields, and a union
 * cannot be destructured on a key its every member does not have.
 */
export const WRITTEN_ROWS: Partial<VerbEntry>[] = (VERBS as readonly VerbEntry[]).map(
  ({ field: _field, key: _key, names: _names, tombstone: _tombstone, ...written }) => written,
)

/**
 * What a row whose triple has no entry above degrades to: still true, only vaguer. Only
 * reachable for a triple this app no longer writes, since a live one is a row in the
 * catalogue and a missing message is a type error.
 *
 * `deleted` has no entries on purpose. There the column-less verb says the entity itself is
 * gone, so degrading a removed photo to "deleted the route" would be a lie rather than a
 * vaguer truth. Those fall straight through to {@link GENERIC}.
 */
const DEGRADED: Partial<Record<`${EventObjectType}:${EventVerb}`, MessageKey>> = {
  'area:update': 'events_areaUpdated',
  'ascent:create': 'events_ascentCreated',
  'ascent:update': 'events_ascentUpdated',
  'block:update': 'events_blockUpdated',
  'route:update': 'events_routeUpdated',
}

/** True of any row whatsoever, which is all that is left to say about one nothing above matches. */
const GENERIC: MessageKey = 'events_genericChange'

/**
 * Entities whose `newValue` scopes the verb rather than a column. Derived from the entries
 * that declare one, so a second value-scoped family needs no change here.
 *
 * Declared above {@link BY_ID}, which builds its keys through `verbId` at module load: as a
 * `const` this sits in the temporal dead zone until its own line runs.
 */
const VALUE_SCOPED = new Set<string>(
  VERBS.filter((entry) => 'value' in entry).map((entry) => `${entry.objectType}:${entry.verb}`),
)

const BY_ID = new Map<string, VerbEntry>(VERBS.map((verb) => [verbId(verb), verb]))

/**
 * The fields that pick an entry. Both a stored row and a catalogue entry satisfy it, which is
 * how `verbs.test.ts` can feed the catalogue back in to prove every entry is reachable.
 */
export type VerbLookup = Partial<Pick<VerbEntry, 'columnName' | 'value'>> &
  Pick<VerbEntry, 'objectType' | 'verb'> & { cleared?: boolean }

/**
 * The catalogue entry a stored row matches, or `undefined` for a row no writer can emit.
 *
 * Deliberately takes the wide shape rather than the narrow write triple: it reads stored
 * lines, including ones from migrated history like `route:update:retired` that no current writer produces
 * and that DEGRADED and GENERIC exist for. Narrow seam for writing, wide seam for reading.
 */
export function verbEntry(line: VerbLookup): undefined | VerbEntry {
  // A cleared column first, then the plain entry as fallback: only one column has both, and every
  // other cleared value belongs to the same sentence as a set one ("edited the description" covers
  // a description that was emptied).
  return (line.cleared === true ? BY_ID.get(verbId(line)) : undefined) ?? BY_ID.get(verbId({ ...line, cleared: false }))
}

/**
 * The sentence a row renders as: its catalogue entry, the vaguer verb for its entity, or the
 * generic one. Always a key the catalogue has, so nothing can print itself onto a card.
 */
export function verbKey(line: VerbLookup): MessageKey {
  return (
    verbEntry(line)?.key ??
    // A deletion never degrades to the vaguer verb for its entity: "edited" for something that is
    // gone is worse than saying nothing specific at all.
    (line.verb === 'delete' || line.verb === 'remove' ? undefined : DEGRADED[`${line.objectType}:${line.verb}`]) ??
    GENERIC
  )
}

/** Built the same way for the catalogue and for a line, so the two can only match or both fail. */
function verbId(line: VerbLookup): string {
  const base = `${line.objectType}:${line.verb}`
  // A reorder's column is `order:<blockId>`, made unique per block by the (event, column) index.
  const column = base === 'block:update' && line.columnName?.startsWith('order:') ? 'order' : line.columnName
  const scope = VALUE_SCOPED.has(base) ? line.value : column
  const key = scope == null ? base : `${base}:${scope}`
  return line.cleared === true ? `${key}:cleared` : key
}
