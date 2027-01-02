import { sortByName } from '@grnyte/shared/i18n/collator'
import { ms } from '@grnyte/shared/powersync/rows'
import { personName } from '../feed/data/person'
import { missingNotice } from '../pages/missingNotice'
import { m } from '../paraglide/messages'
import { missing, rowsState, type Read, type RowsState } from '../sync/read/missing'
import type { ContentNoticeProps } from '../ui/notice/props'
import { readNotice } from '../ui/notice/readNotice'
import { regionName } from './regions'
import { roleLabel } from './role'

/** One region the device holds, with its owner's name. */
export const REGION_SQL = `select g.nid as id, g.name, g.created_at as createdAt, g.created_by as ownerId,
    (select u.username from users u where u.nid = g.created_by) as owner
  from regions g where g.nid = ?`

/** Its active members, each with their own and their inviter's name. */
export const MEMBERS_SQL = `select m.nid as id, m.user_fk as userId, m.role,
    (select u.username from users u where u.nid = m.user_fk) as name,
    (select u.username from users u where u.nid = m.invited_by) as invitedBy
  from region_members m where m.region_fk = ? and m.is_active = 1`

export interface Member {
  id: number
  /** Left out where the inviter cannot be named, as the PWA does. */
  invitedBy?: string
  name: string
  /** "Owner" for the owner. Nothing for a role this build does not know. */
  role: string | undefined
}

export interface MemberRow {
  id: number
  invitedBy: null | string
  name: null | string
  role: string
  userId: number
}

/** A notice in the members' place: why they cannot show. */
export type MembersNote = ContentNoticeProps & { title: string }

export interface RegionRecord {
  createdAt: null | string
  id: number
  name: null | string
  owner: null | string
  ownerId: null | number
}

interface List {
  offline: boolean
  read: Read
  /** How many members were read. */
  shown: number
  /** The streams with the other members and their names have both arrived once. */
  synced: boolean
}

/** The members by name, as the PWA lists them. Only once they have all arrived: until then one is not yet "Someone". */
export const membersOf = (rows: readonly MemberRow[], ownerId: null | number, locale: string): Member[] =>
  sortByName(
    rows.map(({ id, invitedBy, name, role, userId }) => ({
      id,
      ...(invitedBy ? { invitedBy } : {}),
      name: personName(userId, name, true),
      role: roleLabel(userId === ownerId ? 'owner' : role),
    })),
    locale,
    ({ id }) => id,
  )

/** Why the members section has no rows. The reader's own row comes early, so rows count only once all have arrived. */
export const membersState = ({ shown, synced, ...list }: List): RowsState =>
  // After the streams arrive the read still holds its older rows until it answers again.
  rowsState({ ...list, shown: synced && list.read.answered ? shown : 0, synced })

/** What the members section says in the members' place, and nothing once they are listed. */
export function membersNote(state: RowsState, onRetry: () => void): MembersNote | undefined {
  if (state !== 'failed' && state !== 'notDownloaded') return undefined
  const notice = readNotice(state, onRetry)
  return { ...notice, title: notice.title ?? notice.description }
}

/** The owner's name once the device holds it: nothing while the names are on their way, else why they are missing. */
export const ownerName = (
  { owner, ownerId }: Pick<RegionRecord, 'owner' | 'ownerId'>,
  state: RowsState,
  note?: MembersNote,
): string | undefined => personName(ownerId, owner, state !== 'loading' && note == null) || note?.title

// The members to list per state: nothing while they load, none where a note stands in their place.
const none = (): Member[] => []
const LISTED: Partial<Record<RowsState, typeof membersOf>> = {
  empty: none,
  failed: none,
  notDownloaded: none,
  rows: membersOf,
}

/** Everything the region's page shows, from what the device answered. Nothing for a value that is still loading. */
export function regionPage(page: {
  locale: string
  /** The read of the members, and whether both of their streams have arrived once. */
  members: Read
  membersSynced: boolean
  offline: boolean
  onRetry: () => void
  read: Read
  region: RegionRecord | undefined
  rows: readonly MemberRow[]
  /** The stream with the regions has arrived once. */
  synced: boolean
}) {
  const { offline, onRetry, region, rows } = page
  const members = membersState({ offline, read: page.members, shown: rows.length, synced: page.membersSynced })
  const note = membersNote(members, onRetry)
  const why = missing({ ...page.read, offline, synced: page.synced })
  // "Not found" only once the stream with the regions has arrived.
  const state = why === 'gone' ? 'notFound' : why
  return {
    createdAt: region && (ms(region.createdAt) ?? 0),
    members: LISTED[members]?.(rows, region?.ownerId ?? null, page.locale),
    name: region && regionName(region.name),
    note,
    notice: region ? undefined : missingNotice({ onRetry, state, what: 'region' }),
    owner: region && ownerName(region, members, note),
    region,
    title: region ? regionName(region.name) : m.regions_title(),
  }
}
