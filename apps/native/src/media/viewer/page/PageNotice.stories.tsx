import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { PageNotice } from './PageNotice'

const meta = {
  args: { hint: '', icon: 'hourglass', title: '' },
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

export const Preparing: Story = {
  render: (args) => <PageNotice {...args} hint={m.media_preparingHint()} title={m.media_preparing()} />,
}
