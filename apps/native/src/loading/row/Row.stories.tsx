import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Row } from './Row'

const meta = {
  args: { detail: '7a', title: 'Kante' },
  component: Row,
  decorators: [
    (Story) => (
      <View style={{ paddingHorizontal: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Row>
export default meta

type Story = StoryObj<typeof meta>

export const Loaded: Story = {}
export const OneLine: Story = { args: { lines: 1 } }
export const LongTitle: Story = { args: { title: 'Die sehr lange Kante am nördlichen Ende des Sektors' } }
export const Loading: Story = { args: { detail: null, title: null } }
export const DetailLoading: Story = { args: { detail: null } }
export const Thumbnail: Story = {
  args: { lead: 'thumb', leadContent: <View style={{ backgroundColor: BRAND_COLORS.light.tint, flex: 1 }} /> },
}
export const ThumbnailLoading: Story = { args: { lead: 'thumb' } }
export const NoPicture: Story = { args: { lead: 'thumb', leadContent: null } }
export const AvatarLoading: Story = { args: { detail: null, lead: 'avatar', title: null } }
