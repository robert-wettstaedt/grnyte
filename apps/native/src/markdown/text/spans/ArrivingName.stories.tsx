import type { Meta, StoryObj } from '@storybook/react-native'
import { Text } from 'react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { ArrivingName } from './ArrivingName'

const meta = { component: ArrivingName, decorators: onPage } satisfies Meta<typeof ArrivingName>
export default meta

export const InASentence: StoryObj = {
  render: function Render() {
    const look = useMarkdownLook()
    return (
      <Text style={look.text}>
        Before <ArrivingName look={look} /> after.
      </Text>
    )
  },
}
