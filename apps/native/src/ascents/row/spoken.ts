import { formatConditions } from '@grnyte/shared/i18n/units'
import { dayAgo } from '../../i18n/ago'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'
import type { Ascent } from '../ascent'
import { ASCENT_TYPES } from '../types'

export const climberName = ({ climber }: Pick<Ascent, 'climber'>) => (climber === null ? m.profile_unknown() : climber)

export const dayOf = ({ dateTime }: Pick<Ascent, 'dateTime'>, now: number) =>
  dateTime == null ? undefined : dayAgo(dateTime, now)

/** "8°C · 45%", or nothing when the climber gave neither. */
export const conditionsOf = (ascent: Pick<Ascent, 'humidity' | 'temperature'>, imperial: boolean) =>
  formatConditions(ascent.temperature, ascent.humidity, getLocale(), imperial) || undefined

export const waitingOf = ({ pending }: Pick<Ascent, 'pending'>) => (pending ? m.queued_notUploaded() : undefined)

/** What an open row says in words below the note: "8°C · 45% · Not uploaded yet". */
export const factsOf = (ascent: Pick<Ascent, 'humidity' | 'pending' | 'temperature'>, imperial: boolean) =>
  [conditionsOf(ascent, imperial), waitingOf(ascent)].filter(Boolean).join(' · ')

/** The row in one sentence for a screen reader, in the order it is drawn. The note and the photos follow on their own. */
export const spokenRow = (ascent: Ascent, grade: string | undefined, now: number, imperial: boolean) =>
  [
    climberName(ascent),
    ASCENT_TYPES[ascent.type].went(),
    dayOf(ascent, now),
    grade,
    ascent.rating == null ? undefined : m.search_rating({ count: ascent.rating }),
    conditionsOf(ascent, imperial),
    waitingOf(ascent),
  ]
    .filter(Boolean)
    .join(', ')
