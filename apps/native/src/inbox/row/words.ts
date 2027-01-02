import type { MessageKey } from '@grnyte/shared/i18n/message/key'
import { spokenAscent } from '../../feed/ascent/rules'
import { dotted, partsOf, spokenEntry, whenOf, type SentencePart } from '../../feed/entry/sentence/words'
import type { FeedEntity } from '../../feed/rows/entity'
import { messageByKey } from '../../i18n/byKey'
import { m } from '../../paraglide/messages'
import type { GradeOf } from '../../settings/useGradeOf'

/** The thing a row is about. Never a file or a person: a ready video names what it hangs on (`fileParent`). */
export interface InboxAbout {
  /** Absent once the thing is gone. For an ascent it carries `ascentType` and the route's name, grade and stars. */
  entity: FeedEntity | undefined
  ref: { id: string; type: 'area' | 'ascent' | 'block' | 'route' }
}

/** What stands at the start of a row. */
export type InboxLead =
  /** A ready video's frame, by the video's `guid`. */
  | { guid: string; kind: 'video' }
  /** An anonymous notice: community favorite, removal or restore, report. */
  | { icon: 'award' | 'flag' | 'trash'; kind: 'symbol' }
  /** As `Avatar` reads it: `undefined` is a name on its way, `null` someone who can no longer be named. */
  | { kind: 'person'; name: null | string | undefined }

export interface InboxRowView {
  about: InboxAbout | undefined
  /** Epoch ms. */
  createdAt: number
  id: number
  lead: InboxLead
  /** Only for a reader in more than one region; the row shows it whenever it is set. */
  region: string | undefined
  sentence: {
    key: MessageKey
    params: { actor?: string; count?: number; name?: string; region?: string; role?: string }
  }
  /** Unread on arrival for this visit, not `read_at`. */
  unread: boolean
}

/** The sentence with its names apart. The name of who acted can be on its way. */
export function inboxParts({ sentence }: Pick<InboxRowView, 'sentence'>) {
  const { actor, name, ...plain } = sentence.params
  return partsOf(
    (marks) => messageByKey(sentence.key, { ...plain, ...marks }),
    { actor, name },
    (place) => place === 'actor',
  )
}

/** The line below: the region, for a reader in several, and the time. */
export const inboxDetail = ({ createdAt, region }: Pick<InboxRowView, 'createdAt' | 'region'>, now: number) =>
  dotted([...(region ? [region] : []), whenOf(createdAt, now)])

/** The row as a screen reader says it: an unread one says so first. */
export const inboxSpoken = ({ unread }: Pick<InboxRowView, 'unread'>, parts: SentencePart[], detail: string) =>
  `${unread ? `${m.notifications_rowUnread()}, ` : ''}${spokenEntry(parts, detail)}`

const GONE = {
  area: m.areas_deleted,
  ascent: m.ascents_deleted,
  block: m.blocks_deleted,
  route: m.routes_deleted,
}

/** What stands in place of a thing that is gone. A gone sector is an area: nothing is left to tell them apart. */
export const goneWords = (type: InboxAbout['ref']['type']) => GONE[type]()

/** An ascent as a screen reader says it, with where it lies: the label replaces all its row says. */
export const ascentWords = (entity: FeedEntity, where: string, gradeOf: GradeOf) =>
  [spokenAscent({ entity }, gradeOf, false), where].filter(Boolean).join(', ')
