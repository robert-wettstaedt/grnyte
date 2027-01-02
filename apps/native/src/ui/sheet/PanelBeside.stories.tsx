import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { PanelBeside } from './PanelBeside'

const WINDOW = { height: 360, width: 720 }

const meta = {
  args: {
    above: (box) => <View style={{ ...box, backgroundColor: '#444' }} />,
    children: () => <ThemedText style={{ padding: 16 }}>Arc of the roof</ThemedText>,
    narrow: true,
    top: 0,
    window: WINDOW,
  },
  component: PanelBeside,
  decorators: [
    (Story) => (
      <View style={{ ...WINDOW, backgroundColor: '#000' }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof PanelBeside>
export default meta

type Story = StoryObj<typeof meta>

/** Beside a photo in a low window. */
export const Narrow: Story = {}
/** On a tablet. */
export const Wide: Story = { args: { narrow: false } }
