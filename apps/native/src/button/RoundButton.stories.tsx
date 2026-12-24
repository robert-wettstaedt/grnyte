import type { Meta, StoryObj } from '@storybook/react-native'
import { m } from '../paraglide/messages'
import { RoundButton } from './RoundButton'

const meta = {
  args: {
    icon: 'layers',
    label: '',
    onPress: () => undefined,
    testID: 'layers',
  },
  component: RoundButton,
} satisfies Meta<typeof RoundButton>
export default meta

export const Layers: StoryObj<typeof meta> = {
  render: (args) => <RoundButton {...args} label={m.map_toggleLayers()} />,
}

export const Location: StoryObj<typeof meta> = {
  render: (args) => <RoundButton {...args} active={false} icon="locate" label={m.map_showMyLocation()} />,
}

export const Following: StoryObj<typeof meta> = {
  render: (args) => <RoundButton {...args} active icon="locate" label={m.map_followingLocation()} />,
}
