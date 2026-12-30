import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP } from '../../ui/group'
import { withCard, withPage } from '../card/withCard.fixture'
import { RowLine } from './RowLine'

const meta = { component: RowLine, decorators: [withCard, withPage] } satisfies Meta<typeof RowLine>
export default meta
type Story = StoryObj<typeof meta>

export const BetweenRows: Story = {
  render: () => (
    <View>
      <ThemedText style={{ padding: GROUP.padding }}>Riss</ThemedText>
      <RowLine />
      <ThemedText style={{ padding: GROUP.padding }}>Dach</ThemedText>
    </View>
  ),
}
