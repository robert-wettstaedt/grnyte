import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { expect, it } from 'vitest'
import type { LogbookAscent } from '../ascent'
import { dayItems } from './days'

const NOW = Date.UTC(2026, 5, 16, 12)
const TODAY = Date.UTC(2026, 5, 16)
const ascent = (uuid: string) => ({ uuid }) as LogbookAscent

it('puts each day’s ascents under its name, with its first and last row marked', () => {
  const days = [
    { ascents: [ascent('a'), ascent('b')], day: TODAY },
    { ascents: [ascent('c')], day: TODAY - 3 * DAY_MS },
  ]
  expect(
    dayItems(days, NOW).map((item) =>
      'heading' in item ? item.heading : `${item.key}${item.first ? ' first' : ''}${item.last ? ' last' : ''}`,
    ),
  ).toEqual(['Today', 'a first', 'b last', '3 days ago', 'c first last'])
})

it('keeps the key of a day when its name changes overnight', () => {
  const heading = (now: number) => dayItems([{ ascents: [ascent('a')], day: TODAY }], now)[0]
  expect(heading(NOW)).toMatchObject({ heading: 'Today' })
  expect(heading(NOW + DAY_MS)).toMatchObject({ heading: 'Yesterday', key: heading(NOW).key })
})

it('names a day after the phone’s own, as after a flight to the west, by its own name', () => {
  const days = [TODAY + DAY_MS, TODAY].map((day) => ({ ascents: [ascent(`on-${day}`)], day }))
  expect(dayItems(days, NOW).flatMap((item) => ('heading' in item ? item.heading : []))).toEqual(['Tomorrow', 'Today'])
})
