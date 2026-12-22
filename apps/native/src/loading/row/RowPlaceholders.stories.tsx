import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { RowPlaceholders } from './RowPlaceholders'

const meta = {
  component: RowPlaceholders,
  decorators: [
    (Story) => (
      <View style={{ paddingHorizontal: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof RowPlaceholders>
export default meta

type Story = StoryObj<typeof meta>

export const UnknownCount: Story = {}
export const OneLine: Story = { args: { count: 4, lines: 1 } }
export const Avatar: Story = { args: { count: 5, lead: 'avatar' } }
export const Thumbnail: Story = { args: { count: 5, lead: 'thumb' } }
export const MoreThanOneScreen: Story = { args: { count: 200, lead: 'thumb' } }
