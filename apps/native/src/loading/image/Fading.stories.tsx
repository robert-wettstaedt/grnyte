import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import icon from '../../../assets/icon.png'
import { Fading } from './Fading'

const meta = {
  args: { image: { resizeMode: 'cover' }, onLanded: () => undefined, onLoaded: () => undefined, source: icon },
  component: Fading,
  decorators: [
    (Story) => (
      <View style={{ height: 200, margin: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Fading>
export default meta

export const FadesIn: StoryObj<typeof meta> = {}
