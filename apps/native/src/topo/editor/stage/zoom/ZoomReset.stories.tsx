import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { ZoomReset } from './ZoomReset'

/** A press takes it back to fit, where the button goes. */
function At({ zoom }: { zoom: number }) {
  const scale = useSharedValue(zoom)
  return (
    <View style={{ backgroundColor: '#444', height: 200 }}>
      <ZoomReset onPress={() => scale.set(1)} scale={scale} />
    </View>
  )
}

const meta = { args: { zoom: 2 }, component: At } satisfies Meta<typeof At>
export default meta

type Story = StoryObj<typeof meta>

export const Twice: Story = {}
export const Half: Story = { args: { zoom: 0.5 } }
export const Largest: Story = { args: { zoom: 12.4 } }
