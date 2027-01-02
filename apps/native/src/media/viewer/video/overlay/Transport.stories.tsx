import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { aPlayback } from './stories.fixture'
import { Transport } from './Transport'

const meta = {
  args: {
    onHeight: () => undefined,
    onHold: () => undefined,
    onUse: () => undefined,
    playback: aPlayback(),
    shown: true,
  },
  component: Transport,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#567', flex: 1 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Transport>
export default meta

type Story = StoryObj<typeof meta>

export const Playing: Story = {}
export const Paused: Story = { args: { playback: aPlayback({ playing: false }) } }
export const WithSound: Story = { args: { playback: aPlayback({ muted: false }) } }
export const Slow: Story = { args: { playback: aPlayback({ speed: 0.25 }) } }
export const AtTheEnd: Story = { args: { playback: aPlayback({ end: true, playing: false, time: 83 }) } }
export const Hidden: Story = { args: { shown: false } }
