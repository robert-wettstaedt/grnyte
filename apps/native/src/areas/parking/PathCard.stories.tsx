import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { PathCard } from './PathCard'

const meta = {
  args: { onAdd: () => undefined, onUndo: () => undefined },
  component: PathCard,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof PathCard>
export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const WithPath: Story = { args: { approach: '220 m · ~3 min' } }
export const TitleBelow: Story = { args: { approach: '220 m · ~3 min', title: 'Draw path' } }
