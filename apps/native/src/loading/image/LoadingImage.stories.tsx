import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import icon from '../../../assets/icon.png'
import { LoadingImage } from './LoadingImage'

const meta = {
  args: { height: 900, source: undefined, width: 1600 },
  component: LoadingImage,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof LoadingImage>
export default meta

type Story = StoryObj<typeof meta>

export const Waiting: Story = {}
export const WaitingWithoutSize: Story = { args: { height: null, width: null } }
export const Landed: Story = { args: { accessibilityLabel: 'grnyte', resizeMode: 'cover', source: icon } }
export const LandedWithoutSize: Story = { args: { height: null, resizeMode: 'cover', source: icon, width: null } }
