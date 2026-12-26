import type { Meta, StoryObj } from '@storybook/react-native'
import { SearchNotice } from './SearchNotice'

const meta = { args: { query: 'egg' }, component: SearchNotice } satisfies Meta<typeof SearchNotice>
export default meta
type Story = StoryObj<typeof meta>

export const NoMatch: Story = {}
export const LongText: Story = {
  args: { query: 'a very long search that somebody typed without ever finding what they looked for' },
}
