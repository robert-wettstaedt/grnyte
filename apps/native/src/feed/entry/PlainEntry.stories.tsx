import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { aFile } from '../../media/stories.fixture'
import { useTheme } from '../../theme/useTheme'
import type { FeedEntity } from '../ascent/entity'
import { PlainEntry } from './PlainEntry'
import { cardOf, FEED_NOW } from './stories.fixture'

const reactions = [
  { emoji: '🔥', userFk: 2, userName: 'Mira' },
  { emoji: '🔥', userFk: 3, userName: 'Tom' },
]
const block = { entity: { name: 'Nordblock' }, objectType: 'block' } as const

const meta = {
  args: {
    last: true,
    now: FEED_NOW,
    onOpen: nothing,
    onPerson: nothing,
    onReact: nothing,
    view: cardOf<FeedEntity>({ ...block, verb: 'create' }),
  },
  component: PlainEntry,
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
} satisfies Meta<typeof PlainEntry>
export default meta
type Story = StoryObj<typeof meta>

export const Added: Story = {}
export const QuietEdit: Story = { args: { view: { ...cardOf<FeedEntity>(block), tier: 'compact' } } }
export const PhotoWithReactions: Story = {
  args: {
    view: cardOf<FeedEntity>({
      entity: { files: [{ ...aFile(), bunnyStreamFk: undefined }], name: 'Riss' },
      objectId: 'photo',
      objectType: 'file',
      parent: { id: 1, type: 'route' },
      reactions,
      verb: 'add',
    }),
  },
}
export const Deleted: Story = {
  args: {
    onOpen: undefined,
    view: cardOf<FeedEntity>({ entity: { name: 'Riss' }, objectType: 'route', verb: 'delete' }),
  },
}
export const WithoutARow: Story = {
  args: { onOpen: undefined, view: cardOf<FeedEntity>({ objectType: 'user', verb: 'leave' }) },
}
