import { groupByDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import { gradesOf } from '../../../route/gradesOf.fixture'
import { anAscent, NOW, photos, renderNote } from '../../stories.fixture'
import type { LogbookAscent } from '../ascent'
import type { RowContent } from '../LogbookRow'

const nothing = () => undefined
const TODAY = NOW - (NOW % DAY_MS)
const NAMES = ['Morning Traverse', 'Left Heel', 'Riss', 'Schattenkante', 'Slab for Breakfast', 'Dach']
const PLACES = [
  ['North Forest', 'Block 4'],
  ['Chironico', 'Nordblock'],
  ['North Forest', 'Block 11'],
]

/** So many ascents, three on every third day, some with a note or photos. */
export const daysClimbed = (count: number) =>
  groupByDay(
    Array.from({ length: count }, (_, i): LogbookAscent => ({
      ...anAscent({
        dateTime: TODAY - Math.floor(i / 3) * 3 * DAY_MS,
        files: i % 7 === 1 ? photos(6) : [],
        gradeFk: [16, undefined, undefined, undefined][i % 4],
        id: count - i,
        notes: i % 5 === 0 ? 'Left heel is the key, and the crimp only holds when it is cold. The top is easy.' : '',
        type: (['flash', 'redpoint', 'attempt', 'repeat'] as const)[i % 4],
        uuid: `ascent-${count - i}`,
      }),
      route: {
        gradeFk: [19, 16][i % 2],
        id: i,
        name: NAMES[i % NAMES.length],
        places: PLACES[i % PLACES.length],
        rating: i % 4,
      },
    })),
  )

/** What a row of a story shows and does. */
export const rowOf = (ascent: LogbookAscent): RowContent => ({
  actions: ['edit', 'delete'],
  ascent,
  gradeOf: gradesOf({ 16: '6C+', 19: '7A' }),
  imperial: false,
  onAction: nothing,
  onMedia: nothing,
  onRoute: nothing,
  renderNote,
})
