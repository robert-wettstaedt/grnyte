import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { useGroupColors } from '../../../ui/group'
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
      const { background } = useTheme()
      const { page } = useGroupColors()
      return (
        <View
          style={{ backgroundColor: args.ground === 'group' ? page : background, flexGrow: 1, paddingVertical: 16 }}
        >
          <Story />
        </View>
      )
    },
  ],
  render: function Row(args) {
    const { surface, text } = useTheme()
    const { group } = useGroupColors()
    return (
      <ToggleRow {...args} ground={args.ground === 'group' ? group : surface}>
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
/** On the page's own color, as in the feed. */
export const OnThePage: Story = { args: { ground: 'surface' } }
