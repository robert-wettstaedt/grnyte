import type { Meta, StoryObj } from '@storybook/react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { ListNotice } from './ListNotice'
import { listNotice } from './notice'

const empty = { description: 'Save a route and it shows here.', icon: 'bookmark', title: 'No favorite routes' } as const
const noticeOf = (state: 'empty' | 'failed' | 'notDownloaded') =>
  listNotice({ empty, onRetry: () => undefined, rows: 'rows', rowsFailed: false, state }) ?? empty

const meta = {
  args: { announce: false, bottom: 0, notice: empty },
  component: ListNotice,
  decorators: [
    (Story) => (
      <SafeAreaProvider>
        <Story />
      </SafeAreaProvider>
    ),
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof ListNotice>
export default meta
type Story = StoryObj<typeof meta>

/** A list without routes, in the list's own words. */
export const Empty: Story = {}
/** The read failed: "Retry" reads again. */
export const Failed: Story = { render: (args) => <ListNotice {...args} notice={noticeOf('failed')} /> }
/** The list never reached the device. */
export const NotDownloaded: Story = { render: (args) => <ListNotice {...args} notice={noticeOf('notDownloaded')} /> }
