import type { Meta, StoryObj } from '@storybook/react-native'
import { UserRow } from './UserRow'

const meta = { args: { name: 'ada lovelace' }, component: UserRow } satisfies Meta<typeof UserRow>
export default meta
type Story = StoryObj<typeof meta>

export const Named: Story = {}
export const Trailing: Story = { args: { trailing: '🔥' } }
export const LongName: Story = {
  args: { name: 'a climber with a very long name that takes more than one line of the row' },
}
export const NameNotArrived: Story = { args: { name: undefined } }
