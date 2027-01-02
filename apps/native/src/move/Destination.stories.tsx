import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { Destination } from './Destination'

const meta = {
  args: { onMove: () => {}, target: { label: 'Move to South' } },
  component: Destination,
  // Over the end of a list, as on the page.
  decorators: [
    (Story) => (
      <View style={{ flex: 1 }}>
        {Array.from({ length: 30 }, (_, row) => (
          <ThemedText key={row}>{`Row ${row + 1}`}</ThemedText>
        ))}
        <Story />
      </View>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Destination>
export default meta

type Story = StoryObj<typeof meta>

export const Ready: Story = {}
export const Busy: Story = { args: { busy: true } }
export const Hint: Story = { args: { target: { hint: 'Open a sector first' } } }
export const HintOnGlass: Story = { args: { glass: true, target: { hint: 'Select what you want to move' } } }
export const Waiting: Story = { args: { target: undefined } }
export const LongName: Story = {
  args: {
    target: { label: 'Move to The very long name of a sector that does not fit on one line' },
  },
}
