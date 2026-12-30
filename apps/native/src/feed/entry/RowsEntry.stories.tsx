import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP } from '../../ui/group'
import { withCard, withPage } from '../card/withCard.fixture'
import type { FeedEntity } from '../rows/entity'
import { RowsEntry } from './RowsEntry'
import { cardOf, FEED_NOW } from './stories.fixture'

const route = (objectId: number, name: string, promoted = false) =>
  ({
    entity: { name },
    objectId,
    objectType: 'route',
    parent: { id: 5, type: 'block' },
    promoted,
    verb: 'create',
  }) as const
const FIVE = [route(1, 'Riss'), route(2, 'Dach'), route(3, 'Platte'), route(4, 'Kante'), route(5, 'Quergang')]

const meta = {
  args: {
    gradeOf: () => '6B',
    imperial: false,
    now: FEED_NOW,
    onMedia: nothing,
    onReact: nothing,
    renderRow: (row) => (
      <View style={{ padding: GROUP.padding }}>
        <ThemedText>{row.entity?.name}</ThemedText>
      </View>
    ),
    view: cardOf<FeedEntity>(route(1, 'Riss')),
  },
  component: RowsEntry,
  decorators: [withCard, withPage],
} satisfies Meta<typeof RowsEntry>
export default meta
type Story = StoryObj<typeof meta>

export const One: Story = {}
export const WithClaim: Story = { args: { view: cardOf<FeedEntity>(route(1, 'Riss', true)) } }
const renamed = (id: number, name: string) => ({
  ...route(id, name),
  changes: [{ columnName: 'name', newValue: name, objectId: undefined, objectType: undefined, oldValue: 'Alt' }],
  verb: 'update' as const,
})
/** The last row lists what changed, also below the line that opens more rows. */
export const Edited: Story = { args: { view: cardOf<FeedEntity>(renamed(1, 'Riss')) } }
export const EditedWithMore: Story = {
  args: { view: cardOf<FeedEntity>(...FIVE.slice(1), renamed(1, 'Riss')) },
}
export const WithMore: Story = { args: { view: cardOf<FeedEntity>(...FIVE) } }
