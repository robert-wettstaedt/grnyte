import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { GradePill } from './GradePill'

const meta = {
  args: { gradeId: 10, label: '6A' },
  component: GradePill,
  decorators: [
    (Story) => (
      <View style={{ alignItems: 'flex-start', padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof GradePill>
export default meta

type Story = StoryObj<typeof meta>

export const Graded: Story = {}
export const Hard: Story = { args: { gradeId: 25, label: '8A+' } }
export const Ungraded: Story = { args: { gradeId: undefined, label: '?' } }
