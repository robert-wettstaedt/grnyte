import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { renderNote } from '../../ascents/stories.fixture'
import { nothing } from '../../auth/story.harness'
import { useTheme } from '../../theme/useTheme'
import { cardOf, FEED_NOW } from '../entry/stories.fixture'
import type { FeedEntity } from '../rows/entity'
import { FeedCard } from './FeedCard'

const entity: FeedEntity = { ascentType: 'redpoint', climberFk: 1, gradeFk: 16, name: 'Riss', rating: 3, routeId: 1 }
const createdAt = FEED_NOW - 7_200_000

const meta = {
  args: {
    gradeOf: () => '7A',
    imperial: false,
    now: FEED_NOW,
    onFollow: nothing,
    onMedia: nothing,
    onPerson: nothing,
    onReact: nothing,
    onRoute: nothing,
    renderNote,
    view: cardOf<FeedEntity>({ createdAt, entity, objectType: 'ascent', verb: 'create' }),
  },
  component: FeedCard,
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
} satisfies Meta<typeof FeedCard>
export default meta
type Story = StoryObj<typeof meta>

export const Ascent: Story = {}
export const Place: Story = {
  args: {
    view: cardOf<FeedEntity>({
      createdAt,
      entity: { name: 'Nordblock', places: ['Paese'] },
      objectType: 'block',
      verb: 'create',
    }),
  },
}
export const Plain: Story = {
  args: { view: cardOf<FeedEntity>({ createdAt, entity: { name: 'Mira' }, objectType: 'user', verb: 'accept' }) },
}
