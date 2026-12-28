import type { EventChangeItem, EventListItem } from '@grnyte/shared/entities/feed/event/item'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { withNames } from '../../markdown/names/withNames.fixture'
import { useTheme } from '../../theme/useTheme'
import { cardOf, FEED_NOW } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { ChangesRow } from './ChangesRow'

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
    reader: { gradeOf: (id: number) => GRADES[id], imperial: false, now: FEED_NOW },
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
