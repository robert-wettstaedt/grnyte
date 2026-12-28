import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { aFile, withMedia } from '../../media/stories.fixture'
import { useTheme } from '../../theme/useTheme'
import type { FeedEntity } from '../rows/entity'
import { PlainEntry } from './PlainEntry'
import { cardOf, FEED_NOW } from './stories.fixture'

const reactions = [
  { emoji: '🔥', userFk: 2, userName: 'Mira' },
  { emoji: '🔥', userFk: 3, userName: 'Tom' },
]
const photo = (id: string, more: Parameters<typeof aFile>[0] = {}) => ({
  entity: { files: [{ ...aFile({ id, ...more }), bunnyStreamFk: more.guid }], name: 'Riss', places: [] },
  objectId: id,
  objectType: 'file' as const,
  parent: { id: 1, type: 'route' as const },
  verb: 'add' as const,
})
const block = { entity: { name: 'Nordblock' }, objectType: 'block' } as const

const meta = {
  args: {
    gradeOf: () => undefined,
    imperial: false,
    now: FEED_NOW,
    onMedia: nothing,
    onOpen: nothing,
    onPerson: nothing,
    onReact: nothing,
    view: cardOf<FeedEntity>({ ...block, verb: 'create' }),
  },
  component: PlainEntry,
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
} satisfies Meta<typeof PlainEntry>
export default meta
type Story = StoryObj<typeof meta>

export const Added: Story = {}
export const Photo: Story = { args: { view: cardOf<FeedEntity>(photo('a')) } }
export const Photos: Story = {
  args: { view: cardOf<FeedEntity>(photo('a', { aspect: 9 / 16 }), photo('b'), photo('c')) },
}
export const Video: Story = { args: { view: cardOf<FeedEntity>(photo('v', { aspect: undefined, guid: 'v' })) } }
export const PhotoWithReactions: Story = { args: { view: cardOf<FeedEntity>({ ...photo('a'), reactions }) } }
export const Deleted: Story = {
  args: {
    onOpen: undefined,
    view: cardOf<FeedEntity>({ entity: { name: 'Riss' }, objectType: 'route', verb: 'delete' }),
  },
}
export const WithoutARow: Story = {
  args: { onOpen: undefined, view: cardOf<FeedEntity>({ objectType: 'user', verb: 'leave' }) },
}
/** It has no box, so the row that lists the change is one of its own. */
export const Role: Story = {
  args: {
    onOpen: undefined,
    view: cardOf<FeedEntity>({
      changes: [
        {
          columnName: 'role',
          newValue: 'region_maintainer',
          objectId: undefined,
          objectType: undefined,
          oldValue: 'region_user',
        },
      ],
      entity: { name: 'Mira' },
      objectType: 'user',
      verb: 'update',
    }),
  },
}
