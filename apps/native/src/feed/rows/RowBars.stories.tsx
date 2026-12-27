import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { useTheme } from '../../theme/useTheme'
import { RowBars } from './RowBars'

const barOf = (eventId: number, emoji?: string) => ({
  chips: emoji == null ? [] : [{ count: 2, emoji, mine: false, names: ['Ada', 'Mira'] }],
  commentCount: 0,
  eventId,
  readonly: false,
  regionFk: 1,
})

const meta = {
  args: { adds: true, bar: barOf(1, '🔥'), onReact: nothing, others: [] },
  component: RowBars,
  decorators: [
    (Story) => {
      const { surface } = useTheme()
      return (
        <View style={{ backgroundColor: surface, flex: 1, justifyContent: 'center', padding: 16 }}>
          <Story />
        </View>
      )
    },
  ],
} satisfies Meta<typeof RowBars>
export default meta
type Story = StoryObj<typeof meta>

export const Own: Story = {}
/** Those of a second event stand below, without a button. */
export const WithOthers: Story = { args: { others: [barOf(2, '💪')] } }
