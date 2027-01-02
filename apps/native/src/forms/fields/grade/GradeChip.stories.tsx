import { Host } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import { GradeChip } from './GradeChip'

const meta = {
  args: { easier: false, gradeId: 14, label: '7A' },
  component: GradeChip,
  decorators: [
    (Story) => (
      <Host matchContents>
        <Story />
      </Host>
    ),
  ],
} satisfies Meta<typeof GradeChip>

export default meta
type Story = StoryObj<typeof meta>

export const Graded: Story = {}
export const Empty: Story = { args: { gradeId: undefined, label: 'None' } }
