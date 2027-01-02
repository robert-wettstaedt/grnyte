import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { useGroupColors } from '../ui/group'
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
function OnGroupPage({ markdown }: { markdown: string }) {
  const { page } = useGroupColors()
  return (
    <View style={{ backgroundColor: page, padding: 16 }}>
      <CollapsibleMarkdown ground={page} markdown={markdown} />
    </View>
  )
}

/** On another ground than the screen's: the cut end fades into that one. */
export const OnAGround: Story = { render: ({ markdown }) => <OnGroupPage markdown={markdown} /> }
/** On glass nothing is behind the text to fade into. */
export const NoFade: Story = { args: { ground: null } }
