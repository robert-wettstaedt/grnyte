import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { splitSentence } from '@grnyte/shared/i18n/message/sentence'
import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
import { dayDate, timeAgo, timeOfDay } from '../../../i18n/ago'
import { messageByKey } from '../../../i18n/byKey'
import { m } from '../../../paraglide/messages'

/** What the frame of an entry reads off its card. */
export type EntryView = Pick<
  EventCardView,
  'actor' | 'climbedAt' | 'climberName' | 'createdAt' | 'entityName' | 'headline' | 'summary'
>

export interface SentencePart {
  kind: 'name' | 'text' | 'unnamed' | 'waiting'
  text: string
}

/** Here `{name}` is a person, whose name can be on its way, not a thing that may have none. */
const ABOUT_A_MEMBER = ['events_userDeletedRole', 'events_userUpdatedRole']

/** The line below: the counts, the day of the ascent when it was another one, and the time. */
export function detailOf(
  { climbedAt, createdAt, summary }: Pick<EntryView, 'climbedAt' | 'createdAt' | 'summary'>,
  now: number,
) {
  const said = [
    // A count stays with its word.
    ...(summary ?? []).map((part) =>
      part.key == null ? part.text : messageByKey(part.key, part.params).replace(/(\d) /g, '$1\u00a0'),
    ),
    ...(climbedAt == null ? [] : [m.events_summaryClimbedOn({ date: dayDate(climbedAt, now) })]),
    whenOf(createdAt, now),
  ]
  return dotted(said)
}

/** When it happened. The list has a heading for each day, so an older entry says only when on that day. */
export const whenOf = (createdAt: number, now: number) =>
  calendarDay(createdAt) >= calendarDay(now) ? timeAgo(createdAt, now) : timeOfDay(createdAt)

/** The parts of a second line. The dot stays with what it follows. */
export const dotted = (said: string[]) => said.join('\u00a0· ')

/** A translated sentence with its names apart. A place without a name waits if it is a person, else it is unnamed. */
export function partsOf<Place extends string>(
  resolve: (marks: Record<string, string>) => string,
  names: Record<Place, string | undefined>,
  isPerson: (place: Place) => boolean,
): SentencePart[] {
  return splitSentence(resolve, Object.keys(names) as Place[]).map((segment) => {
    if (segment.text != null) return { kind: 'text', text: segment.text }
    const { part } = segment
    const name = names[part]
    if (name) return { kind: 'name', text: name }
    return isPerson(part)
      ? { kind: 'waiting', text: m.profile_unknown() }
      : { kind: 'unnamed', text: m.common_unnamed() }
  })
}

/** The sentence with its names apart. The name of a person can be on its way, and then stands as "Someone". */
export const sentenceOf = (view: Pick<EntryView, 'actor' | 'climberName' | 'entityName' | 'headline'>) =>
  partsOf(
    (marks) => messageByKey(view.headline.key, { ...view.headline.params, ...marks }),
    { actor: view.actor.name, climber: view.climberName, name: view.entityName },
    (place) => place !== 'name' || ABOUT_A_MEMBER.includes(view.headline.key),
  )

/** The entry as a screen reader says it. It cannot say that a name is on its way. */
export const spokenEntry = (parts: SentencePart[], detail: string) =>
  `${parts.map(({ text }) => text).join('')}, ${detail}`
