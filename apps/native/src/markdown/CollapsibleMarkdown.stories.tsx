import type { Meta, StoryObj } from '@storybook/react-native'
import { CollapsibleMarkdown } from './CollapsibleMarkdown'
import markdown from './Markdown.stories'
import { SAMPLES } from './text/samples'

const meta = {
  args: { markdown: SAMPLES.basic },
  component: CollapsibleMarkdown,
  decorators: markdown.decorators,
} satisfies Meta<typeof CollapsibleMarkdown>
export default meta

type Story = StoryObj<typeof meta>

export const Long: Story = {}
export const Short: Story = { args: { markdown: 'Two lines at most.' } }
