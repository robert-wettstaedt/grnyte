import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { useMarkdownLook } from '../look'
import { onPage } from '../onPage'
import { InText } from './InText'

const meta = { component: InText, decorators: onPage } satisfies Meta<typeof InText>
export default meta

export const InASentence: StoryObj = {
  render: function Render() {
    const look = useMarkdownLook()
    return (
      <Text style={look.text}>
        Before{' '}
        <InText look={look} words="a box">
          <View style={{ backgroundColor: look.colors.tint, height: 20, width: 20 }} />
        </InText>{' '}
        after.
      </Text>
    )
  },
}
