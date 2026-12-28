import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { MoreRow } from './MoreRow'

const meta = {
  args: { expanded: false, last: true, onToggle: nothing, text: '2 more · 1 photo' },
  component: MoreRow,
  decorators: [
    (Story) => (
      <View style={{ paddingVertical: 16 }}>
        <Story />
      </View>
    ),
  ],
  render: function Render(args) {
    const [expanded, setExpanded] = useState(args.expanded)
    return <MoreRow {...args} expanded={expanded} onToggle={() => setExpanded((open) => !open)} />
  },
} satisfies Meta<typeof MoreRow>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = { args: { expanded: true } }
