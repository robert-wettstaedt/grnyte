import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { nothing } from '../../../auth/story.harness'
import { aFile, withMedia } from '../../../media/stories.fixture'
import { useTheme } from '../../../theme/useTheme'
import { PlaceEntry } from '../../place/PlaceEntry'
import { Reacting } from '../../reaction/Reacting.fixture'
import type { FeedEntity } from '../../rows/entity'
import { PlainEntry } from '../PlainEntry'
import { cardOf, FEED_NOW } from '../stories.fixture'
import { EditEntry } from './EditEntry'

type Event = Partial<EventListItem<FeedEntity>>
const route = (id: number, name: string, more: Event = {}): Event => ({
  changes: [{ columnName: 'name', newValue: name, objectId: undefined, objectType: undefined, oldValue: 'Alte Linie' }],
  entity: { gradeFk: 13, name, places: ['Paese', 'Nordblock'], rating: 2, routeId: 1 },
  id,
  objectId: id,
  objectType: 'route',
  parent: { id: 5, type: 'block' },
  parentEntity: { name: 'Nordblock' },
  ...more,
})
const ONE = cardOf<FeedEntity>(route(1, 'Kante direkt'))
const SEVERAL = cardOf<FeedEntity>(route(1, 'Riss'), route(2, 'Dach'), route(3, 'Platte'))

const meta = {
  args: { children: () => null, now: FEED_NOW, view: ONE },
  component: EditEntry,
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
  render: ({ view: first }) => (
    <>
      <Reacting view={first}>
        {({ onReact, view }) => (
          <EditEntry now={FEED_NOW} view={view}>
            {(closes) => (
              <PlaceEntry
                closes={closes}
                gradeOf={() => '6B'}
                imperial={false}
                now={FEED_NOW}
                onMedia={nothing}
                onOpen={nothing}
                onPerson={nothing}
                onReact={onReact}
                view={view}
              />
            )}
          </EditEntry>
        )}
      </Reacting>
      <EditEntry last now={FEED_NOW} view={SEVERAL}>
        {(closes) => (
          <PlainEntry
            closes={closes}
            gradeOf={() => '6B'}
            imperial={false}
            now={FEED_NOW}
            onMedia={nothing}
            onReact={nothing}
            view={SEVERAL}
          />
        )}
      </EditEntry>
    </>
  ),
} satisfies Meta<typeof EditEntry>
export default meta
type Story = StoryObj<typeof meta>

/** Opens, takes a reaction and gives it back. The entry below shows what moves. */
export const One: Story = {}
export const Several: Story = { args: { view: SEVERAL } }
/** More than an entry shows at once: opened, a line at its end opens the rest. */
export const Many: Story = {
  args: {
    view: cardOf<FeedEntity>(
      ...['Riss', 'Dach', 'Platte', 'Kante', 'Pfeiler', 'Verschneidung'].map((name, index) => route(index + 1, name)),
    ),
  },
}
/** `compact` as after the next read of the feed: taking the reaction back brings the arrow. */
export const WithAReaction: Story = {
  args: {
    view: {
      ...cardOf<FeedEntity>(route(1, 'Kante direkt', { reactions: [{ emoji: '🔥', userFk: 9, userName: 'Ada' }] })),
      tier: 'compact',
    },
  },
}
/** Another's reaction stays, so the arrow never comes. */
export const AnothersReaction: Story = {
  args: {
    view: cardOf<FeedEntity>(route(1, 'Kante direkt', { reactions: [{ emoji: '🔥', userFk: 3, userName: 'Mara' }] })),
  },
}
export const LongName: Story = {
  args: { view: cardOf<FeedEntity>(route(1, 'Die unendliche Geschichte vom linken Pfeiler, direkter Ausstieg')) },
}
export const NameOnItsWay: Story = {
  args: { view: cardOf<FeedEntity>(route(1, 'Kante direkt', { actor: { id: 1, name: '' } })) },
}
export const Video: Story = {
  args: {
    view: cardOf<FeedEntity>(
      route(1, 'Kante direkt', {
        changes: [
          {
            columnName: 'source',
            newValue: 'Ada Beispiel',
            objectId: undefined,
            objectType: undefined,
            oldValue: 'Bo Muster',
          },
        ],
        entity: {
          files: [{ ...aFile({ guid: 'v', id: 'v' }), bunnyStreamFk: 'v' }],
          gradeFk: 13,
          name: 'Kante direkt',
          places: ['Paese'],
          routeId: 1,
        },
        objectId: 'v',
        objectType: 'file',
        parent: { id: 1, type: 'route' },
      }),
    ),
  },
}
