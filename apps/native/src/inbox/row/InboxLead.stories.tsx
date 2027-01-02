import type { Meta, StoryObj } from '@storybook/react-native'
import { withCard, withPage } from '../../feed/card/withCard.fixture'
import { withMedia } from '../../media/stories.fixture'
import { InboxLead } from './InboxLead'

const meta = {
  args: { lead: { kind: 'person', name: 'Jonas' } },
  component: InboxLead,
  decorators: [withMedia, withCard, withPage],
} satisfies Meta<typeof InboxLead>
export default meta
type Story = StoryObj<typeof meta>

export const Person: Story = {}
export const NameOnItsWay: Story = { args: { lead: { kind: 'person', name: undefined } } }
export const NobodyToName: Story = { args: { lead: { kind: 'person', name: null } } }
export const Favorite: Story = { args: { lead: { icon: 'award', kind: 'symbol' } } }
export const Removal: Story = { args: { lead: { icon: 'trash', kind: 'symbol' } } }
export const Report: Story = { args: { lead: { icon: 'flag', kind: 'symbol' } } }
export const Video: Story = { args: { lead: { guid: 'v', kind: 'video' } } }
export const VideoWithoutFrame: Story = { args: { lead: { guid: 'fail', kind: 'video' } } }
