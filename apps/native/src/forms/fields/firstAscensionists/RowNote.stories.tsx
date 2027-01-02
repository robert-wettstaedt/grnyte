import { Host, ListItem } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { RowNote } from './RowNote'

const meta = {
  args: { children: '@anna' },
  component: RowNote,
  render: (args) => (
    <Host matchContents={{ vertical: true }}>
      <ListItem supportingText={<RowNote {...args} />}>Anna</ListItem>
    </Host>
  ),
} satisfies Meta<typeof RowNote>

export default meta
type Story = StoryObj<typeof meta>

export const Short: Story = {}
export const Long: Story = { args: { children: 'On the long way up and all the way back down, which stays' } }
