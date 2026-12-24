import type { Meta, StoryObj } from '@storybook/react-native'
import { RecentList } from './RecentList'

const meta = {
  args: {
    onClear: () => undefined,
    onPick: () => undefined,
    onRemove: () => undefined,
    recents: [
      { id: 'a', text: 'Egg' },
      { id: 'b', text: 'Chironico' },
      { id: 'c', text: 'a very long search that somebody typed without ever finding what they looked for' },
    ],
  },
  component: RecentList,
} satisfies Meta<typeof RecentList>
export default meta
type Story = StoryObj<typeof meta>

export const Some: Story = {}
export const None: Story = { args: { recents: [] } }
