import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Sentence } from './Sentence'

const meta = {
  args: {
    parts: [
      { kind: 'name', text: 'Jonas' },
      { kind: 'text', text: ' renamed the route ' },
      { kind: 'name', text: 'Kante direkt' },
    ],
  },
  component: Sentence,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Sentence>
export default meta
type Story = StoryObj<typeof meta>

const WAITING = [{ kind: 'waiting' as const, text: 'Someone' }]
export const Large: Story = {}
export const Small: Story = { args: { detail: '2 hours ago' } }
export const Waiting: Story = { args: { parts: WAITING } }
export const SmallAndWaiting: Story = { args: { detail: '2 hours ago', parts: WAITING } }
