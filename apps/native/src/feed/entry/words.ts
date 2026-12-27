import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { splitSentence } from '@grnyte/shared/i18n/message/sentence'
import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
import { dayDate, timeAgo, timeOfDay } from '../../i18n/ago'
import { messageByKey } from '../../i18n/byKey'
import { m } from '../../paraglide/messages'

/** What the frame of an entry reads off its card. */
export type EntryView = Pick<
  EventCardView,
  'actor' | 'climbedAt' | 'climberName' | 'createdAt' | 'entityName' | 'headline' | 'summary'
>

export interface SentencePart {
  kind: 'name' | 'text' | 'unnamed'
  text: string
}

const PLACES = ['actor', 'climber', 'name'] as const

/** Here `{name}` is a person, whose name can be on its way, not a thing that may have none. */
const ABOUT_A_MEMBER = ['events_userDeletedRole', 'events_userUpdatedRole']

/** The line below: the counts, the day of the climb when it was another one, and the time. */
export function detailOf(
  { climbedAt, createdAt, summary }: Pick<EntryView, 'climbedAt' | 'createdAt' | 'summary'>,
  now: number,
) {
  return [
    ...(summary ?? []).map((part) => (part.key == null ? part.text : messageByKey(part.key, part.params))),
    ...(climbedAt == null ? [] : [m.events_summaryClimbedOn({ date: dayDate(climbedAt, now) })]),
    // The list has a heading for each day, so an older entry says only when on that day.
    // The number stays with its unit. The whole time in one piece would break inside a word at the largest text.
    calendarDay(createdAt) >= calendarDay(now)
      ? timeAgo(createdAt, now).replace(/(\d) /, '$1\u00a0')
      : timeOfDay(createdAt),
  ].join(' · ')
}

/** The sentence with its names apart, or nothing while the name of a person in it is on its way. */
export function sentenceOf(
  view: Pick<EntryView, 'actor' | 'climberName' | 'entityName' | 'headline'>,
): SentencePart[] | undefined {
  const names: Record<(typeof PLACES)[number], string | undefined> = {
    actor: view.actor.name,
    climber: view.climberName,
    name: view.entityName,
  }
  const parts = splitSentence((marks) => messageByKey(view.headline.key, { ...view.headline.params, ...marks }), PLACES)
  const aboutAMember = ABOUT_A_MEMBER.includes(view.headline.key)
  if (parts.some(({ part }) => part != null && (part !== 'name' || aboutAMember) && !names[part])) return undefined
  return parts.map(({ part, text }) => {
    if (part == null) return { kind: 'text', text }
    const name = names[part]
    return name ? { kind: 'name', text: name } : { kind: 'unnamed', text: m.common_unnamed() }
  })
}

/** The entry as a screen reader says it: only the line below while the sentence waits. */
export const spokenEntry = (parts: SentencePart[] | undefined, detail: string) =>
  parts == null ? detail : `${parts.map((part) => part.text).join('')}, ${detail}`
