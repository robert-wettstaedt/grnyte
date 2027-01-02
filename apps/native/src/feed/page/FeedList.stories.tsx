import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { Button } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { renderNote } from '../../ascents/stories.fixture'
import { nothing } from '../../auth/story.harness'
import { aFile, withMedia } from '../../media/stories.fixture'
import { m } from '../../paraglide/messages'
import { readNotice } from '../../ui/notice/readNotice'
import { FeedCard } from '../card/FeedCard'
import { cardOf, FEED_NOW } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { FeedEnd } from './FeedEnd'
import { FeedList } from './FeedList'
import { useTop } from './useTop'

const block = (id: number, createdAt: number, name = `Block ${id}`) =>
  ({ createdAt, entity: { name, places: ['Paese'] }, id, objectId: id, objectType: 'block', verb: 'create' }) as const
const VIEWS = Array.from({ length: 30 }, (_, index) =>
  cardOf<FeedEntity>(block(30 - index, FEED_NOW - 3_600_000 - Math.floor(index / 6) * DAY_MS - (index % 6) * 60_000)),
)

const ascent = (id: number, name: string, note?: string) =>
  ({
    createdAt: FEED_NOW - 7_200_000,
    entity: {
      ascentType: 'redpoint',
      climbedAt: Date.UTC(2026, 11, 24),
      climberFk: 1,
      gradeFk: 16,
      name,
      note,
      rating: 3,
      routeId: 1,
    },
    id,
    objectId: id,
    objectType: 'ascent',
    verb: 'create',
  }) as const
const ASCENTS = [
  ascent(
    91,
    'Riss',
    'Left heel high, then no hesitation at the lip. The last move is easier than it looks once you trust the foot, and the crimp stays dry even after rain.',
  ),
  ascent(92, 'Dach'),
]
const SESSION = cardOf<FeedEntity>(...ASCENTS)
const LONG_SESSION = cardOf<FeedEntity>(
  ...Array.from({ length: 12 }, (_, index) => ascent(120 + index, `Riss ${index + 1}`)),
)
const HOUR_AGO = FEED_NOW - 3_600_000
const route = (id: number, name: string) =>
  ({
    createdAt: HOUR_AGO,
    entity: { gradeFk: 16, name, places: ['Paese', 'Nordblock'], rating: 2, routeId: 1 },
    id,
    objectId: id,
    objectType: 'route',
    parent: { id: 20, type: 'block' },
    parentEntity: { name: 'Nordblock' },
    verb: 'create',
  }) as const
/** On a city's square. */
const NEW_BLOCK = {
  ...block(84, HOUR_AGO, 'Nordblock'),
  entity: { geolocation: { estimated: false, lat: 47.9959, long: 7.8522 }, name: 'Nordblock', places: ['Paese'] },
}
const photo = (objectId: string, id: number) => ({
  createdAt: HOUR_AGO,
  entity: { files: [{ ...aFile({ id: objectId }), bunnyStreamFk: undefined }], name: 'Riss', places: [] },
  id,
  objectId,
  objectType: 'file' as const,
  parent: { id: 1, type: 'route' as const },
  verb: 'add' as const,
})

const endAt = (end: ComponentProps<typeof FeedEnd>['end']): ComponentProps<typeof FeedEnd> => ({
  end,
  onOlder: nothing,
  onRetry: nothing,
})

interface Props extends Omit<ComponentProps<typeof FeedList<EventCardView<FeedEntity>>>, 'list' | 'renderEntry'> {
  /** What the first entry becomes, in place of a new one above it. */
  grown?: (typeof VIEWS)[number]
}

/** Takes new entries in as the page does: at the top, and scrolls there first. */
function Page({ grown, views: first, ...props }: Props) {
  const [views, setViews] = useState(first)
  const { list, toTop, whenReached } = useTop()
  whenReached(() => {
    if (grown) return setViews([grown, ...views.slice(1)])
    const id = 100 + views.length
    setViews([cardOf<FeedEntity>(block(id, FEED_NOW - 1_800_000 + id * 1000, 'New block')), ...views])
  })
  return (
    <>
      <FeedList
        {...props}
        list={list}
        renderEntry={(view) => (
          <FeedCard
            gradeOf={() => '7A'}
            imperial={false}
            now={FEED_NOW}
            onFollow={nothing}
            onMedia={nothing}
            onPerson={nothing}
            onReact={nothing}
            onRoute={nothing}
            renderNote={renderNote}
            view={view}
          />
        )}
        views={views}
      />
      <Button onPress={toTop} testID="takeIn" title="Take in a new entry" />
    </>
  )
}

const meta = {
  args: { now: FEED_NOW, views: VIEWS },
  component: Page,
  decorators: [
    withMedia,
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof Page>
export default meta
type Story = StoryObj<typeof meta>

export const Days: Story = {}
export const Ascents: Story = { args: { views: [VIEWS[0], SESSION, ...VIEWS.slice(6, 9)] } }
/** Opening and closing the rest moves the entries below. */
export const LongSession: Story = { args: { views: [LONG_SESSION, ...VIEWS.slice(6, 9)] } }
export const FirstGrows: Story = {
  args: { grown: cardOf<FeedEntity>(ascent(93, 'Kante'), ...ASCENTS), views: [SESSION, ...VIEWS.slice(6, 9)] },
}
/** What the community added to the guidebook, beside an ascent. */
export const Guidebook: Story = {
  args: {
    views: [
      cardOf<FeedEntity>(route(71, 'Kante direkt')),
      cardOf<FeedEntity>(route(72, 'Riss'), route(73, 'Dach'), route(74, 'Platte')),
      cardOf<FeedEntity>(photo('a', 81), photo('b', 82), photo('c', 83)),
      cardOf<FeedEntity>(NEW_BLOCK),
      VIEWS[0],
      SESSION,
    ],
  },
}
const edit = (...events: Parameters<typeof cardOf<FeedEntity>>) =>
  cardOf<FeedEntity>(...events.map((each) => ({ ...each, verb: 'update' as const })))
/** Edits among what weighs more. */
export const Edits: Story = {
  args: {
    views: [
      cardOf<FeedEntity>(route(71, 'Kante direkt')),
      edit(route(75, 'Riss')),
      edit(route(76, 'Dach'), route(77, 'Platte')),
      edit(block(78, HOUR_AGO, 'Nordblock')),
      SESSION,
      edit({ ...route(80, 'Gone'), entity: undefined }),
      edit({
        ...ascent(94, 'Kante'),
        changes: [{ columnName: 'source', newValue: 'b', objectId: undefined, objectType: undefined, oldValue: 'a' }],
        objectId: 'v',
        objectType: 'file',
        parent: { id: 94, type: 'ascent' },
      }),
      edit(block(79, HOUR_AGO - DAY_MS, 'Westblock')),
    ],
  },
}
const REACTIONS = [
  { emoji: '🔥', userFk: 2, userName: 'Mira' },
  { emoji: '💪', userFk: 3, userName: 'Tom' },
]
const PROJECT = { days: 41, kind: 'project', sessions: 5 } as const
/** One of each, for the look of the whole page. */
export const EveryKind: Story = {
  args: {
    views: [
      cardOf<FeedEntity>(
        {
          ...ASCENTS[0],
          entity: { ...ASCENTS[0].entity, accolade: PROJECT, files: photo('p', 95).entity.files },
          reactions: REACTIONS,
        },
        ASCENTS[1],
      ),
      edit(route(75, 'Kante')),
      cardOf<FeedEntity>({ ...photo('a', 81), reactions: REACTIONS }, photo('b', 82)),
      cardOf<FeedEntity>({ createdAt: HOUR_AGO, id: 96, objectType: 'user', verb: 'accept' }),
      cardOf<FeedEntity>(NEW_BLOCK),
      edit(route(76, 'Dach'), route(77, 'Platte')),
      cardOf<FeedEntity>({ ...route(97, 'Alte Linie'), entity: { name: 'Alte Linie', places: [] }, verb: 'delete' }),
    ],
  },
}
export const Empty: Story = {
  args: { views: [] },
  render: (args) => (
    <Page {...args} notice={{ description: m.feed_emptyBody(), icon: 'feed', title: m.feed_empty() }} />
  ),
}
export const Loading: Story = { args: { loading: true, views: [] } }
export const Failed: Story = { args: { notice: readNotice('failed', nothing), views: [] } }
export const NotDownloaded: Story = { args: { notice: readNotice('notDownloaded', nothing), views: [] } }
export const Older: Story = { args: { end: endAt('older'), views: VIEWS.slice(0, 2) } }
export const Reading: Story = { args: { end: endAt('reading'), views: VIEWS.slice(0, 2) } }
export const NoConnection: Story = { args: { end: endAt('offline'), views: VIEWS.slice(0, 2) } }
export const FailedAtTheEnd: Story = { args: { end: endAt('failed'), views: VIEWS.slice(0, 2) } }
