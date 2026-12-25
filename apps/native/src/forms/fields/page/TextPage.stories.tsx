import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { TextPage } from './TextPage'

const meta = {
  args: {
    label: 'Notes',
    name: 'notes',
    onChangeText: () => undefined,
    placeholder: 'Add a description…',
    value: '',
  },
  component: TextPage,
  // Keeps what is typed, as a form does: a change of appearance or text size writes it again.
  render: function Render(args) {
    const [value, setValue] = useState(args.value)
    return <TextPage {...args} onChangeText={setValue} value={value} />
  },
} satisfies Meta<typeof TextPage>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
/** More than fits above the keyboard. */
export const Long: Story = {
  args: {
    value: Array.from({ length: 40 }, (_, index) => `Line ${index + 1}: left heel high, then the sloper.`).join('\n'),
  },
}
