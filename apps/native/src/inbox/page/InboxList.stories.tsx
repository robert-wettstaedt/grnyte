import { DAY_MS } from '@grnyte/shared/i18n/relativeTime'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { Button } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { nothing } from '../../auth/story.harness'
import { FEED_NOW } from '../../feed/entry/stories.fixture'
import { withMedia } from '../../media/stories.fixture'
import type { InboxItem } from '../data/row'
import { ABOUT, GRADE_OF, rowOf } from '../row/stories.fixture'
import type { InboxRowView } from '../row/words'
import { InboxList } from './InboxList'

const item = (view: Partial<InboxRowView>, source: Partial<InboxItem['source']> = {}): InboxItem => ({
  source: {
    commentId: undefined,
    decisionId: undefined,
    eventId: 1,
    fileId: undefined,
    regionId: 1,
    sourceType: 'comment_reply',
    ...source,
  },
  view: rowOf(view),
})
const by = (key: 'comment' | 'inviteAccepted' | 'mention' | 'reaction', actor: string) =>
  ({
    lead: { kind: 'person', name: actor },
    sentence: { key: `notifications_${key}`, params: { actor } },
  }) as const

const HOUR = 3_600_000
const ROWS = [
  item({ id: 99, unread: true }),
  item({ about: ABOUT.ascent, createdAt: FEED_NOW - 3 * HOUR, id: 98, unread: true, ...by('reaction', 'Mira') }),
  item(
    {
      about: ABOUT.block,
      createdAt: FEED_NOW - 4 * HOUR,
      id: 97,
      lead: { guid: 'v', kind: 'video' },
      sentence: { key: 'notifications_videoReady', params: {} },
      unread: true,
    },
    { eventId: undefined, fileId: 'v', sourceType: 'video_ready' },
  ),
  item({ about: ABOUT.area, createdAt: FEED_NOW - DAY_MS, id: 96, ...by('mention', 'Tom') }),
  item(
    {
      about: undefined,
      createdAt: FEED_NOW - DAY_MS - HOUR,
      id: 95,
      lead: { icon: 'trash', kind: 'symbol' },
      sentence: { key: 'notifications_contentRemoved', params: { count: 1, name: 'Kante direkt' } },
    },
    { decisionId: 1, sourceType: 'content_removed' },
  ),
  item({ createdAt: FEED_NOW - 2 * DAY_MS, id: 94, ...by('comment', 'Lea') }),
  item(
    { about: undefined, createdAt: FEED_NOW - 2 * DAY_MS - HOUR, id: 93, ...by('inviteAccepted', 'Mara') },
    { eventId: undefined, sourceType: 'invite_accepted' },
  ),
]
const MANY = Array.from({ length: 30 }, (_, index) =>
  item({
    createdAt: FEED_NOW - 2 * HOUR - index * 2 * HOUR,
    id: 90 - index,
    ...by('comment', `Climber ${90 - index}`),
  }),
)

function Page({ offer, rows: first, ...props }: ComponentProps<typeof InboxList>) {
  const [rows, setRows] = useState(first)
  const [dismissed, setDismissed] = useState(offer.view.dismissed)
  return (
    <>
      <InboxList
        {...props}
        offer={{ ...offer, onDismiss: () => setDismissed(true), view: { ...offer.view, dismissed } }}
        rows={rows}
      />
      <Button
        onPress={() => {
          const id = 100 + rows.length
          setRows([item({ createdAt: FEED_NOW - HOUR + id, id, unread: true, ...by('mention', 'Nina') }), ...rows])
        }}
        testID="arrive"
        title="A new one arrives"
      />
    </>
  )
}

const offering = { onDismiss: nothing, onEnable: async () => {}, onOpenSettings: nothing }
const ALLOWED = { ...offering, view: { dismissed: false, state: 'granted' } } as const
const NEVER_ASKED = { ...offering, view: { dismissed: false, state: 'prompt' } } as const

const meta = {
  args: {
    announce: false,
    gradeOf: GRADE_OF,
    now: FEED_NOW,
    offer: ALLOWED,
    onFeed: nothing,
    onOpen: nothing,
    onRetry: nothing,
    rows: ROWS,
    state: 'answered',
  },
  component: Page,
  decorators: [
    withMedia,
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
} satisfies Meta<typeof Page>
export default meta
type Story = StoryObj<typeof meta>

export const Days: Story = {}
export const Offer: Story = { args: { offer: NEVER_ASKED } }
export const Many: Story = { args: { rows: MANY } }
export const Loading: Story = { args: { rows: [], state: 'loading' } }
export const LoadingWithOffer: Story = { args: { offer: NEVER_ASKED, rows: [], state: 'loading' } }
export const Empty: Story = { args: { rows: [], state: 'empty' } }
export const EmptyWithOffer: Story = { args: { offer: NEVER_ASKED, rows: [], state: 'empty' } }
export const Failed: Story = { args: { rows: [], state: 'failed' } }
export const NotDownloaded: Story = { args: { rows: [], state: 'notDownloaded' } }
