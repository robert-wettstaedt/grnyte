import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../../auth/story.harness'
import { Avatar } from '../../../profile/Avatar'
import { withCard, withPage } from '../../card/withCard.fixture'
import { EntryHead } from './EntryHead'

const meta = {
  args: {
    detail: '2 hours ago',
    lead: <Avatar name="Jonas" />,
    parts: [
      { kind: 'name', text: 'Jonas' },
      { kind: 'text', text: ' renamed the route ' },
      { kind: 'name', text: 'Kante direkt' },
    ],
    spoken: 'Jonas renamed the route Kante direkt, 2 hours ago',
  },
  component: EntryHead,
  decorators: [withCard, withPage],
} satisfies Meta<typeof EntryHead>
export default meta
type Story = StoryObj<typeof meta>

export const Plain: Story = {}
export const Link: Story = { args: { onOpen: nothing } }
export const WithMark: Story = {
  args: { mark: <View style={{ backgroundColor: '#888', borderRadius: 5, height: 10, width: 10 }} /> },
}
export const RoomToClose: Story = { args: { closes: true } }
