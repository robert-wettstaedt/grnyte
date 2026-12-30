import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { useCardColors, useGroupColors } from '../../../ui/group'
import { ToggleRow } from './ToggleRow'

const meta = {
  args: {
    children: null,
    expanded: false,
    first: true,
    ground: 'group',
    indent: 0,
    label: 'Riss, Redpointed, 7A',
    last: true,
    onToggle: () => undefined,
  },
  component: ToggleRow,
  decorators: [
    (Story, { args }) => {
      const { card } = useCardColors()
      const { page } = useGroupColors()
      return (
        <View style={{ backgroundColor: args.ground === 'group' ? page : card, flexGrow: 1, paddingVertical: 16 }}>
          <Story />
        </View>
      )
    },
  ],
  render: function Row(args) {
    const { text } = useTheme()
    const { group } = useGroupColors()
    return (
      <ToggleRow {...args} ground={args.ground && group}>
        <Text style={{ color: text }}>{args.expanded ? 'Riss\n\nEverything about it' : 'Riss'}</Text>
      </ToggleRow>
    )
  },
} satisfies Meta<typeof ToggleRow>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = { args: { expanded: true } }
export const Between: Story = { args: { first: false, last: false } }
export const Linked: Story = { args: { highlight: true } }
/** Nothing to open: no press, and text for a screen reader. */
export const Plain: Story = { args: { onToggle: undefined } }
/** Without a ground of its own, in a card of the feed. */
export const InACard: Story = { args: { ground: undefined } }
