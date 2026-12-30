import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { nothing } from '../../auth/story.harness'
import { withCard, withPage } from '../card/withCard.fixture'
import { MoreRow } from './MoreRow'

const meta = {
  args: { expanded: false, onToggle: nothing, text: '2 more · 1 photo' },
  component: MoreRow,
  decorators: [withCard, withPage],
  render: function Render(args) {
    const [expanded, setExpanded] = useState(args.expanded)
    return <MoreRow {...args} expanded={expanded} onToggle={() => setExpanded((open) => !open)} />
  },
} satisfies Meta<typeof MoreRow>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = { args: { expanded: true } }
