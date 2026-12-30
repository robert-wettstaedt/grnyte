import type { EventChangeItem, EventListItem } from '@grnyte/shared/entities/feed/event/item'
import { stringifyTopoChange, stringifyTopoLines, type TopoAction } from '@grnyte/shared/entities/guidebook/topo/change'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { withNames } from '../../markdown/names/withNames.fixture'
import { withMedia } from '../../media/stories.fixture'
import { gradesOf } from '../../route/gradesOf.fixture'
import { useTheme } from '../../theme/useTheme'
import { cardOf, FEED_NOW } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { ChangesRow } from './ChangesRow'
import { withTopos } from './topo/withTopos.fixture'

const GRADES: Record<number, string> = { 10: '5C', 16: '7A' }
const change = (columnName: string, oldValue?: string, newValue?: string): EventChangeItem => ({
  columnName,
  newValue,
  objectId: undefined,
  objectType: undefined,
  oldValue,
})
const edit = (
  name: string | undefined,
  changes: EventChangeItem[],
  more: Partial<EventListItem<FeedEntity>> = {},
): Partial<EventListItem<FeedEntity>> => ({
  changes,
  entity: name == null ? undefined : { name },
  objectId: name ?? 'gone',
  objectType: 'route',
  parent: { id: 5, type: 'block' },
  verb: 'update',
  ...more,
})
const changedOf = (...events: Partial<EventListItem<FeedEntity>>[]) => cardOf<FeedEntity>(...events).changed
const moved = (name: string, from?: string, to?: string, more: EventChangeItem[] = []) =>
  edit(name, [change('location', from, to), ...more], { objectType: 'block', parent: { id: 1, type: 'area' } })
const ofTopo = (
  name: string,
  action: TopoAction,
  topoId?: number,
  more: Partial<EventListItem<FeedEntity>> = {},
): Partial<EventListItem<FeedEntity>> => ({
  ...edit(name, []),
  metadata: stringifyTopoChange({ action, topoId }),
  objectType: 'block',
  parent: { id: 1, type: 'area' },
  ...more,
})
const drawn = (name: string, routeFk: number, path: string) => ({ name, path, routeFk, topType: 'top' })
const redrawn = change(
  'topo',
  stringifyTopoLines([
    drawn('Rampe', 2, 'M0.2,0.85 L0.4,0.6 L0.42,0.3 Z'),
    drawn('Kante', 4, 'M0.75,0.9 L0.8,0.5 L0.72,0.2 Z'),
    drawn('Riss', 5, 'M0.9,0.8 L0.92,0.3 Z'),
  ]),
  stringifyTopoLines([
    drawn('Rampe', 2, 'M0.15,0.8 L0.3,0.55 L0.35,0.25 Z'),
    drawn('Platte', 3, 'M0.5,0.85 L0.55,0.5 L0.5,0.15 Z M0.6,0.8'),
    drawn('Riss', 5, 'M0.9,0.8 L0.92,0.3 Z'),
  ]),
)
const NAME = change('name', 'Alte Kante', 'Neue Kante')
const GRADE = change('gradeFk', '10', '16')
const LONG = 'Die lange Verschneidung links neben dem großen Dach'

const meta = {
  args: {
    changed: changedOf(
      edit('Neue Kante', [
        NAME,
        GRADE,
        change('rating', '1', '3'),
        change('firstAscentYear', undefined, '2019'),
        change('firstAscensionists', undefined, 'Ada Beispiel,Bo Muster'),
        change('tags', 'roof', 'slab,crimpy'),
        change('parent', 'Nordblock', '\u00012'),
      ]),
    ),
    first: true,
    reader: { gradeOf: gradesOf(GRADES), imperial: false, now: FEED_NOW },
  },
  component: ChangesRow,
  decorators: [
    (Story) => {
      const { background } = useTheme()
      return (
        <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: background }}>
          <Story />
        </ScrollView>
      )
    },
  ],
} satisfies Meta<typeof ChangesRow>
export default meta
type Story = StoryObj<typeof meta>

/** Each opens the sheet with what its name says. */
export const Route: Story = {}
export const Ascent: Story = {
  args: {
    changed: changedOf(
      edit(
        'Riss',
        [
          change('type', 'attempt', 'flash'),
          change('dateTime', '2025-12-20', '2026-12-21'),
          change('temperature', '18', '-3'),
          change('humidity', undefined, '45'),
        ],
        { objectType: 'ascent' },
      ),
    ),
  },
}
export const Source: Story = {
  args: {
    changed: changedOf(
      edit('Riss', [change('source', 'https://www.example.com/a', 'https://video.example.org/b')], {
        objectType: 'file',
        parent: { id: 1, type: 'route' },
      }),
    ),
  },
}
export const LongNames: Story = {
  args: { changed: changedOf(edit(LONG, [change('name', LONG, `${LONG} (direkt)`), GRADE])) },
}
export const SeveralPlaces: Story = {
  args: {
    changed: changedOf(...['Riss', 'Dach', 'Platte', 'Kante', 'Pfeiler'].map((name) => edit(name, [NAME, GRADE]))),
  },
}
/** A text goes below its label, among values that stand beside theirs. */
export const Texts: Story = {
  args: {
    changed: changedOf(
      edit('Neue Kante', [
        NAME,
        change(
          'description',
          'Sit start on the left edge, then up the arete to the good hold.',
          'Sit start on the low right edge, then up the arete to the good hold. The landing is uneven, bring two pads.',
        ),
        GRADE,
      ]),
      edit('Riss', [change('description', undefined, 'A long crack with a mossy top.')]),
    ),
  },
}
/** Every sentence there is for a position. The last one was stored without coordinates. */
export const Positions: Story = {
  args: {
    changed: changedOf(
      moved('Block 4', '47.995900,7.852200', '47.996150,7.852550', [change('name', 'Block 3', 'Block 4')]),
      moved('Dachblock', '47.995900,7.852200', '~47.996800,7.851000'),
      moved('Nordblock', undefined, '47.996150,7.852550'),
      moved('Südblock', '~47.996150,7.852550', '47.996150,7.852550'),
      moved('Turm', '47.995900,7.852200'),
      moved('Alter Block'),
    ),
  },
  decorators: [withMedia],
}
export const Parking: Story = {
  args: {
    changed: changedOf({
      entity: { name: 'Steinbruch' },
      metadata: '47.995900,7.852200',
      objectId: 3,
      objectType: 'area',
      verb: 'add',
    }),
  },
  decorators: [withMedia],
}
/** So many pictures of the map at once. */
export const ManyPositions: Story = {
  args: {
    changed: changedOf(
      ...Array.from({ length: 25 }, (_, index) =>
        moved(`Block ${index + 1}`, `${47.99 + index / 1000},7.852200`, `${47.9903 + index / 1000},7.852900`),
      ),
    ),
  },
  decorators: [withMedia],
}
/** Every way to change a topo. The photo of the fourth does not load, the last ones have none. */
export const Topos: Story = {
  args: {
    changed: changedOf(
      ofTopo('Nordblock', 'lines', 1, { changes: [redrawn] }),
      ofTopo('Dachblock', 'photoAdded', 2),
      ofTopo('Südblock', 'photoReplaced', 1),
      ofTopo('Turm', 'lines', 3, { changes: [redrawn] }),
      ofTopo('Westblock', 'photoRemoved', 99, { verb: 'remove' }),
      ofTopo('Ostblock', 'reordered'),
      ofTopo('Alter Block', 'lines', 99),
    ),
  },
  decorators: [withMedia, withTopos],
}
/** So many photos at once. */
export const ManyTopos: Story = {
  args: {
    changed: changedOf(
      ...Array.from({ length: 25 }, (_, index) =>
        ofTopo(`Block ${index + 1}`, 'lines', 101 + index, { changes: [redrawn] }),
      ),
    ),
  },
  decorators: [withMedia, withTopos],
}
/** The names come from the device, but for one that is not there. */
export const Names: Story = {
  args: {
    changed: changedOf(
      edit('Neue Kante', [
        GRADE,
        change(
          'description',
          'The same start as !routes:12!, then left. Better than !routes:99!.',
          'The same start as !blocks:3!, then left. Better than !routes:99!. Thanks to !users:7!.',
        ),
      ]),
    ),
  },
  decorators: [withNames],
}
/** The grades have not arrived, and the route is gone. */
export const Unknown: Story = {
  args: { changed: changedOf(edit(undefined, [change('gradeFk', '1', '16')])) },
}
export const LastOfABox: Story = { args: { first: false } }
