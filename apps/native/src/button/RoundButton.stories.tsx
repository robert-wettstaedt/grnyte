import en from '@grnyte/shared/messages/en'
import type { Meta, StoryObj } from '@storybook/react-native'
import { RoundButton } from './RoundButton'

const meta = {
  args: {
    icon: 'layers',
    label: en.map_toggleLayers,
    onPress: () => undefined,
    testID: 'layers',
  },
  component: RoundButton,
} satisfies Meta<typeof RoundButton>
export default meta

export const Layers: StoryObj<typeof meta> = {}
