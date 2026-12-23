import en from '@grnyte/shared/messages/en'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { PageNotice } from './PageNotice'

const meta = {
  args: { hint: en.media_preparingHint, icon: 'hourglass', title: en.media_preparing },
  component: PageNotice,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof PageNotice>
export default meta

type Story = StoryObj<typeof meta>

export const Preparing: Story = {}
