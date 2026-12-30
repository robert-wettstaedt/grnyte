import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { Button, ScrollView } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { aFile, withMedia } from '../../media/stories.fixture'
import { gradesOf } from '../../route/gradesOf.fixture'
import { useTheme } from '../../theme/useTheme'
import { cardOf, FEED_NOW, READER } from '../entry/stories.fixture'
import { Reacting } from '../reaction/Reacting.fixture'
import type { FeedEntity } from '../rows/entity'
import { PlaceEntry } from './PlaceEntry'

const GRADES: Record<number, string> = { 10: '5C', 13: '6B', 16: '7A', 17: '7A+' }
type Event = Partial<EventListItem<FeedEntity>>
const NORDBLOCK = { parent: { id: 5, type: 'block' }, parentEntity: { name: 'Nordblock' } } as const

const SQUARE = { estimated: false, lat: 47.9959, long: 7.8522 }

let id = 0
const route = (name: string, entity: Partial<FeedEntity> = {}, more: Event = {}): Event => ({
  entity: { gradeFk: 13, name, places: ['Paese', 'Nordblock'], rating: 2, routeId: 1, ...entity },
  objectId: ++id,
  objectType: 'route',
  verb: 'create',
  ...NORDBLOCK,
  ...more,
})
const place = (objectType: 'area' | 'block', name: string, entity: Partial<FeedEntity> = {}): Event => ({
  entity: { name, places: ['Chironico'], ...entity },
  objectId: ++id,
  objectType,
  verb: 'create',
})
const photo = (fileId: string, objectId: number | string | undefined, more: Event = {}): Event => ({
  entity: { ...route('Riss').entity, files: [{ ...aFile({ id: fileId }), bunnyStreamFk: undefined }], name: 'Riss' },
  objectId: fileId,
  objectType: 'file',
  parent: { id: objectId ?? 1, type: 'route' },
  verb: 'add',
  ...more,
})
const several = (more: Event = {}) => [
  route('Riss', { gradeFk: 16, rating: 3 }),
  route('Dach', { gradeFk: 17 }),
  route('Platte', { gradeFk: 10, rating: 1 }, more),
]
const REACTIONS = [
  { emoji: '🔥', userFk: 2, userName: 'Mira' },
  { emoji: '💪', userFk: 3, userName: 'Tom' },
]
const LATER = [
  { emoji: '🔥', userFk: 4, userName: 'Lena' },
  { emoji: '👍', userFk: READER, userName: 'Ada' },
]
const RISS = route('Riss')
const GROWING = [RISS, ...several().slice(1)]

/** A sync adds a route to an entry that shows already. */
function Growing(props: ComponentProps<typeof PlaceEntry>) {
  const [count, setCount] = useState(1)
  return (
    <>
      <PlaceEntry {...props} view={cardOf<FeedEntity>(...GROWING.slice(0, count).reverse())} />
      <Button onPress={() => setCount((before) => (before % GROWING.length) + 1)} title="Take in a new route" />
    </>
  )
}

const meta = {
  args: {
    gradeOf: gradesOf(GRADES),
    imperial: false,
    now: FEED_NOW,
    onMedia: nothing,
    onOpen: nothing,
    onPerson: nothing,
    onReact: nothing,
    view: cardOf<FeedEntity>(route('Kante direkt')),
  },
  component: PlaceEntry,
  decorators: [
    withMedia,
    (Story) => {
      const { background } = useTheme()
      return (
        <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: background }}>
          <Story />
        </ScrollView>
      )
    },
  ],
} satisfies Meta<typeof PlaceEntry>
export default meta
type Story = StoryObj<typeof meta>

export const Route: Story = {}
/** With a small map. The place is a city's square. */
export const BlockOnMap: Story = {
  args: { view: cardOf<FeedEntity>(place('block', 'Nordblock', { geolocation: SQUARE })) },
}
export const BlockOnMapWithReactions: Story = {
  args: {
    view: cardOf<FeedEntity>({ ...place('block', 'Nordblock', { geolocation: SQUARE }), reactions: REACTIONS }),
  },
}
export const Block: Story = { args: { view: cardOf<FeedEntity>(place('block', 'Nordblock')) } }
export const Area: Story = { args: { view: cardOf<FeedEntity>(place('area', 'Chironico', { places: [] })) } }
export const Sector: Story = { args: { view: cardOf<FeedEntity>(place('area', 'Paese', { sector: true })) } }
export const Several: Story = { args: { view: cardOf<FeedEntity>(...several()) } }
export const MoreThanFour: Story = {
  args: { view: cardOf<FeedEntity>(...several(), route('Kante'), route('Verschneidung'), route('Quergang')) },
}
export const WithPhotos: Story = {
  args: { view: cardOf<FeedEntity>(photo('a', RISS.objectId), photo('b', RISS.objectId), RISS) },
}
export const WithoutNameAndGrade: Story = {
  args: { view: cardOf<FeedEntity>(route('', { gradeFk: undefined, rating: undefined })) },
}
export const LongNames: Story = {
  args: {
    view: cardOf<FeedEntity>(
      route('Die sehr lange Kante am nördlichen Ende des Sektors, Sitzstart links', {
        places: ['Paese oberhalb der Strasse', 'Der grosse Block am Bach unter den Kastanien'],
      }),
    ),
  },
}
export const Favorite: Story = { args: { view: cardOf<FeedEntity>(route('Riss', {}, { promoted: true })) } }
/** The favorite was added third and stands first. */
export const FavoriteAmongSeveral: Story = { args: { view: cardOf<FeedEntity>(...several({ promoted: true })) } }
export const FavoritePhoto: Story = { args: { view: cardOf<FeedEntity>(photo('a', 1, { promoted: true })) } }
export const Reactions: Story = {
  args: { view: cardOf<FeedEntity>({ ...route('Riss'), reactions: REACTIONS }) },
  render: (args) => <Reacting view={args.view}>{(entry) => <PlaceEntry {...args} {...entry} />}</Reacting>,
}
export const ReactionsOnOneOfSeveral: Story = {
  args: { view: cardOf<FeedEntity>(...several({ reactions: REACTIONS })) },
  render: (args) => <Reacting view={args.view}>{(entry) => <PlaceEntry {...args} {...entry} />}</Reacting>,
}
/** The fifth route was edited twice, and both edits have reactions, the later one also the reader's: they show as one set. */
export const ReactionsBehind: Story = {
  args: {
    view: cardOf<FeedEntity>(
      ...several(),
      route('Kante'),
      route('Quergang', {}, { objectId: 900, reactions: REACTIONS }),
      route('Quergang', {}, { objectId: 900, reactions: LATER, verb: 'update' }),
    ),
  },
  render: (args) => <Reacting view={args.view}>{(entry) => <PlaceEntry {...args} {...entry} />}</Reacting>,
}
/** What moves the rows below it. */
export const ReactionsOnTheFirst: Story = {
  args: { view: cardOf<FeedEntity>(route('Kante', {}, { reactions: REACTIONS }), ...several().slice(1)) },
  render: (args) => <Reacting view={args.view}>{(entry) => <PlaceEntry {...args} {...entry} />}</Reacting>,
}
/** Taking it back leaves the button, to choose again. */
export const OwnReactionOnOneOfSeveral: Story = {
  args: {
    view: cardOf<FeedEntity>(...several({ reactions: [{ emoji: '🔥', userFk: READER, userName: 'Ada' }] })),
  },
  render: (args) => <Reacting view={args.view}>{(entry) => <PlaceEntry {...args} {...entry} />}</Reacting>,
}
export const RowComesIn: Story = { render: (args) => <Growing {...args} /> }
