import type { EventChangeItem, EventListItem } from '@grnyte/shared/entities/feed/event/item'
import { objectOf, type EventVerb } from '@grnyte/shared/entities/feed/event/object'
import { eventParentRef } from '@grnyte/shared/entities/feed/event/read/parent'
import { parseAccolade } from '@grnyte/shared/entities/logbook/ascent/accolade'
import { ms } from '@grnyte/shared/powersync/rows'
import { toMediaFile, type FileRow } from '../../media/files'
import { displayName } from '../../sync/refusal'
import type { FeedEntity } from '../rows/entity'
import { personName } from './person'

/** What a card or a notification is about: the stored keys, and the rows they name nested in it. */
export interface AboutRow extends ObjectFks, Objects {
  file: (CardFile & Objects) | null
  subject: Person
}

export interface EventContext {
  /** Everyone the device may hold has arrived, so a name that is missing now never comes. */
  membersSynced: boolean
  /** The names of the reader's regions. */
  regions: ReadonlyMap<number, string>
}
export type Fk = null | number
export type Person = null | { username: string }
interface AreaRow {
  name: string
  parent?: AreaRow | null
  parent_fk: Fk
  type: null | string
}
interface AscentRow {
  accolade: null | string
  author: Person
  created_by: Fk
  date_time: null | string
  files?: CardFile[]
  grade_fk: Fk
  humidity: Fk
  notes: null | string
  rating: Fk
  route: null | RouteRow
  route_fk: Fk
  temperature: Fk
  type: NonNullable<FeedEntity['ascentType']>
}
interface BlockRow {
  area?: AreaRow | null
  area_fk: Fk
  geolocation?: null | { estimated: Fk; lat: null | number; long: null | number }
  name: string
  order: number
}
interface CardFile extends Omit<FileRow, 'readiness' | 'source' | 'username'> {
  area_fk: Fk
  author: Person
  block_fk: Fk
  bunnyStream: null | { readiness: null | string; source: null | string }
  route_fk: Fk
}
/** One card of `EVENT_WINDOW_SQL`: the event's columns with their stored names, and the rows it names nested in it. */
interface CardRow extends AboutRow {
  actor: Person
  actor_fk: Fk
  batch: null | string
  batch_size: Fk
  changes: (ObjectFks & { column_name: string; new_value: null | string; old_value: null | string })[]
  comment_count: Fk
  created_at: string
  metadata: null | string
  nid: number
  promoted: Fk
  reactions: { body: string; user: Person; user_fk: Fk }[]
  region_fk: number
  verb: EventVerb
}
interface ObjectFks {
  area_fk: Fk
  ascent_fk: Fk
  block_fk: Fk
  file_fk: null | string
  route_fk: Fk
  subject_fk: Fk
}
/** What can be the object of an event, each with its own relations. */
interface Objects {
  area?: AreaRow | null
  ascent?: AscentRow | null
  block?: BlockRow | null
  route?: null | RouteRow
}
interface RouteRow {
  block: BlockRow | null
  block_fk: Fk
  name: string
  nid: number
  user_grade_fk: Fk
  user_rating: Fk
}

export const given = <T>(value: null | T | undefined) => value ?? undefined
const named = (row: null | undefined | { name: string; order?: number }): FeedEntity | undefined =>
  row == null ? undefined : { name: row.order == null ? row.name.trim() : displayName(row.name, row.order) }

/** Who acted. Without an id there is nobody to open, as for someone who left. */
const actorOf = ({ actor, actor_fk }: CardRow, name: Name, { membersSynced }: EventContext) => ({
  id: actor == null && membersSynced ? null : actor_fk,
  name: name(actor_fk, actor),
})

/** What the object of an event hangs on. */
// fallow-ignore-next-line complexity -- CRAP only: event.test.ts reads each kind of parent through toEvent
const parentOf = (row: CardRow) => ({
  parent: eventParentRef({
    areaParentFk: row.area?.parent_fk,
    ascentRouteFk: row.ascent?.route_fk,
    blockAreaFk: row.block?.area_fk,
    file: row.file && fileFks(row.file),
    routeBlockFk: row.route?.block_fk,
  }),
  parentEntity: named(row.area?.parent ?? row.block?.area ?? row.route?.block) ?? routeEntity(row.ascent?.route),
})

/** The keys of what a file hangs on, as the shared parent rules read them. */
export const fileFks = (file: CardFile) => ({
  areaFk: file.area_fk,
  ascentFk: file.ascent_fk,
  blockFk: file.block_fk,
  routeFk: file.route_fk,
})

type Name = (id: Fk, person: Person | undefined) => string

/** What a card or a notification is about, from the rows nested in it. */
export function entityOf(row: AboutRow, name: Name): FeedEntity | undefined {
  // For an invitation this is who invited. The shared sentence reads the address from `metadata`.
  if (row.subject_fk != null) return { name: name(row.subject_fk, row.subject) }
  // A file has neither a name nor a page, so it borrows what it hangs on.
  if (row.file != null) return { name: '', ...placeOf(row.file, name), files: [toFile(row.file)] }
  return placeOf(row, name)
}

/** A stored event as the shared rules for grouping, sentences and cards read it. */
export function toEvent(card: string, context: EventContext): EventListItem<FeedEntity> {
  const row = JSON.parse(card) as CardRow
  const object = objectIn(row)
  const name = (id: Fk, person: Person | undefined) => personName(id, person?.username, context.membersSynced)
  return {
    actor: actorOf(row, name, context),
    actorFk: row.actor_fk,
    batch: given(row.batch),
    batchSize: given(row.batch_size),
    changes: row.changes.map(toChange),
    commentCount: row.comment_count ?? 0,
    createdAt: ms(row.created_at) ?? 0,
    entity: entityOf(row, name),
    id: row.nid,
    metadata: given(row.metadata),
    // The database holds exactly one.
    objectId: object?.id ?? 0,
    objectType: object?.type ?? 'area',
    ...parentOf(row),
    promoted: row.promoted === 1,
    reactions: row.reactions.map(({ body, user, user_fk }) => ({
      emoji: body,
      userFk: user_fk,
      userName: name(user_fk, user),
    })),
    region: row.batch == null ? undefined : { name: context.regions.get(row.region_fk) ?? '' },
    regionFk: row.region_fk,
    verb: row.verb,
  }
}

function placeOf({ area, ascent, block, route }: Objects, name: Name): FeedEntity | undefined {
  if (area != null) return { name: area.name.trim(), places: around(area.parent), sector: area.type === 'sector' }
  if (block != null)
    return {
      geolocation: spotOf(block.geolocation),
      name: displayName(block.name, block.order),
      places: around(block.area),
    }
  return routeEntity(route) ?? (ascent == null ? undefined : ascentEntity(ascent, name))
}

const spotOf = (spot: BlockRow['geolocation']): FeedEntity['geolocation'] =>
  spot?.lat == null || spot.long == null
    ? undefined
    : { estimated: spot.estimated === 1, lat: spot.lat, long: spot.long }

const around = (...places: Parameters<typeof named>[0][]) => places.flatMap((place) => named(place)?.name || [])

const routeEntity = (route: null | RouteRow | undefined): FeedEntity | undefined =>
  route == null
    ? undefined
    : {
        gradeFk: given(route.user_grade_fk),
        name: route.name.trim(),
        places: around(route.block?.area, route.block),
        rating: given(route.user_rating),
        routeId: route.nid,
      }

const ascentEntity = (ascent: AscentRow, name: Name): FeedEntity => ({
  name: '',
  ...routeEntity(ascent.route),
  accolade: parseAccolade(ascent.accolade),
  ascentGradeFk: given(ascent.grade_fk),
  ascentRating: given(ascent.rating),
  ascentType: ascent.type,
  climbedAt: given(ms(ascent.date_time)),
  climberFk: given(ascent.created_by),
  climberName: name(ascent.created_by, ascent.author),
  files: (ascent.files ?? []).map(toFile),
  humidity: given(ascent.humidity),
  note: given(ascent.notes),
  temperature: given(ascent.temperature),
})

function toFile(file: CardFile) {
  const media = toMediaFile({
    ...file,
    readiness: file.bunnyStream?.readiness ?? null,
    source: file.bunnyStream?.source ?? null,
    username: file.author?.username ?? null,
  })
  return { ...media, bunnyStreamFk: media.guid }
}

export const objectIn = (row: ObjectFks) =>
  objectOf({
    areaFk: row.area_fk,
    ascentFk: row.ascent_fk,
    blockFk: row.block_fk,
    fileFk: row.file_fk,
    routeFk: row.route_fk,
    subjectFk: row.subject_fk,
  })

function toChange(change: CardRow['changes'][number]): EventChangeItem {
  const object = objectIn(change)
  return {
    columnName: change.column_name,
    newValue: given(change.new_value),
    objectId: object?.id,
    objectType: object?.type,
    oldValue: given(change.old_value),
  }
}
