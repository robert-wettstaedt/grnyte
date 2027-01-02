import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { dayName } from '../../../feed/page/items'
import { section, type AscentItem } from '../../list/items'
import type { LogbookAscent } from '../ascent'

type Days = readonly AscentDay<LogbookAscent>[]

/** As many days as the profile shows. */
export const DAYS = 6

/** The list's lines: each day's name, then its ascents. */
export const dayItems = (days: Days, now: number): AscentItem<LogbookAscent>[] =>
  days.flatMap(({ ascents, day }) => section(ascents, dayName(day, now), `day-${day}`))

export const ascentCount = (days: Days) => days.reduce((sum, { ascents }) => sum + ascents.length, 0)
