import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { nothing } from '../../auth/story.harness'
import { FeedPage } from '../../feed/card/FeedPage.fixture'
import { FEED_NOW } from '../../feed/entry/stories.fixture'
import { withMedia } from '../../media/stories.fixture'
import { InboxRow } from './InboxRow'
import { ABOUT, GRADE_OF, rowOf } from './stories.fixture'

const meta = {
  args: { gradeOf: GRADE_OF, now: FEED_NOW, onAbout: nothing, onOpen: nothing, view: rowOf() },
  component: InboxRow,
  decorators: [
    withMedia,
    (Story) => (
      <FeedPage>
        <Story />
      </FeedPage>
    ),
  ],
} satisfies Meta<typeof InboxRow>
export default meta
type Story = StoryObj<typeof meta>

const by = (key: 'comment' | 'inviteAccepted' | 'mention' | 'reaction', actor = 'Jonas') =>
  ({
    lead: { kind: 'person', name: actor },
    sentence: { key: `notifications_${key}`, params: { actor } },
  }) as const
const video = { guid: 'v', kind: 'video' } as const
const ready = { key: 'notifications_videoReady', params: {} } as const

export const Reply: Story = {}
export const Unread: Story = { args: { view: rowOf({ unread: true }) } }
export const Mention: Story = { args: { view: rowOf({ about: ABOUT.area, ...by('mention') }) } }
export const ReactionOnAnAscent: Story = { args: { view: rowOf({ about: ABOUT.ascent, ...by('reaction') }) } }
export const CommunityFavorite: Story = {
  args: {
    view: rowOf({
      about: ABOUT.ascent,
      lead: { icon: 'award', kind: 'symbol' },
      sentence: { key: 'notifications_communityFavorite', params: {} },
      unread: true,
    }),
  },
}
export const Removal: Story = {
  args: {
    view: rowOf({
      about: undefined,
      lead: { icon: 'trash', kind: 'symbol' },
      sentence: { key: 'notifications_contentRemoved', params: { count: 1, name: 'Kante direkt' } },
    }),
  },
}
export const Report: Story = {
  args: {
    view: rowOf({
      lead: { icon: 'flag', kind: 'symbol' },
      sentence: { key: 'notifications_contentReportedFile', params: { name: 'Riss' } },
      unread: true,
    }),
  },
}
export const RoleChange: Story = {
  args: {
    onOpen: undefined,
    view: rowOf({
      about: undefined,
      lead: { kind: 'person', name: 'Lea' },
      sentence: { key: 'notifications_roleChanged', params: { actor: 'Lea', role: 'Admin' } },
    }),
  },
}
export const AcceptedInvitation: Story = {
  args: { view: rowOf({ about: undefined, ...by('inviteAccepted', 'Mara') }) },
}
export const VideoOnARoute: Story = { args: { view: rowOf({ lead: video, sentence: ready, unread: true }) } }
export const VideoOnABlock: Story = { args: { view: rowOf({ about: ABOUT.block, lead: video, sentence: ready }) } }
export const VideoOnAnAscent: Story = { args: { view: rowOf({ about: ABOUT.ascent, lead: video, sentence: ready }) } }
/** The app has no page of a person, so such a row names nothing below. */
export const AboutAMember: Story = { args: { view: rowOf({ about: undefined, ...by('comment') }) } }
export const DeletedRoute: Story = {
  args: { view: rowOf({ about: { entity: undefined, ref: ABOUT.route.ref }, ...by('comment') }) },
}
export const NameOnItsWay: Story = {
  args: { view: rowOf({ ...by('mention', ''), lead: { kind: 'person', name: undefined }, unread: true }) },
}
export const FormerMember: Story = {
  args: { view: rowOf({ ...by('mention', 'Someone'), lead: { kind: 'person', name: null } }) },
}
export const TwoRegions: Story = { args: { view: rowOf({ region: 'Tessin', unread: true }) } }
export const LongSentence: Story = {
  args: {
    view: rowOf({
      about: undefined,
      lead: { icon: 'flag', kind: 'symbol' },
      region: 'Fränkische Schweiz',
      sentence: {
        key: 'notifications_reportStaysFile',
        params: { name: 'Die unendliche Geschichte vom linken Pfeiler, direkter Ausstieg' },
      },
      unread: true,
    }),
  },
}
export const OlderDay: Story = { args: { view: rowOf({ createdAt: FEED_NOW - 30 * 3_600_000 }) } }
export const UnreadBesideRead: Story = {
  render: (args) => (
    <>
      <InboxRow {...args} view={rowOf({ unread: true })} />
      <InboxRow {...args} view={rowOf({ about: ABOUT.ascent, ...by('reaction'), unread: true })} />
      <InboxRow {...args} view={rowOf({ about: ABOUT.area, ...by('mention') })} />
      <InboxRow {...args} view={rowOf({ about: undefined, ...by('inviteAccepted', 'Mara') })} />
    </>
  ),
}
/** A press on the sentence turns it read and back, for the motion. */
export const TurnsRead: Story = {
  render: function Render(args) {
    const [unread, setUnread] = useState(true)
    return (
      <>
        <InboxRow {...args} onOpen={() => setUnread((before) => !before)} view={rowOf({ unread })} />
        <InboxRow {...args} />
      </>
    )
  },
}
