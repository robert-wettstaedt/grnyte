import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP, groupRow } from '../../ui/group'
import type { FeedEntity } from '../rows/entity'
import { RowsEntry, type RowPlace } from './RowsEntry'
import { cardOf, FEED_NOW } from './stories.fixture'

function Row({ first, last, name }: RowPlace & { name: string | undefined }) {
  const { surface } = useTheme()
  return (
    <View style={[groupRow(first, last), { backgroundColor: surface, padding: GROUP.padding }]}>
      <ThemedText>{name}</ThemedText>
    </View>
  )
}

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
    last: true,
    now: FEED_NOW,
    onMedia: nothing,
    onReact: nothing,
    renderRow: (row, place) => <Row {...place} name={row.entity?.name} />,
    view: cardOf<FeedEntity>(route(1, 'Riss')),
  },
  component: RowsEntry,
} satisfies Meta<typeof RowsEntry>
export default meta
type Story = StoryObj<typeof meta>

export const One: Story = {}
export const WithClaim: Story = { args: { view: cardOf<FeedEntity>(route(1, 'Riss', true)) } }
export const WithMore: Story = { args: { view: cardOf<FeedEntity>(...FIVE) } }
