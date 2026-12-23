import type { Meta, StoryObj } from '@storybook/react-native'
import { Text } from 'react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { GradeBadge } from './GradeBadge'

const meta = { component: GradeBadge, decorators: onPage } satisfies Meta<typeof GradeBadge>
export default meta

export const InASentence: StoryObj = {
  render: function Render() {
    const look = useMarkdownLook()
    return (
      <Text style={look.text}>
        Before <GradeBadge gradeId={10} label="FB 6A" look={look} /> after.
      </Text>
    )
  },
}
