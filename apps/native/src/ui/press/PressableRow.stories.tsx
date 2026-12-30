import type { Meta, StoryObj } from '@storybook/react-native'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP, groupRow, useGroupColors } from '../group'
import { GroupPage } from '../group.fixture'
import { LINK_ROOM } from './linkRoom'
import { PressableRow } from './PressableRow'

const nothing = () => undefined
const LINES = Array.from({ length: 24 }, (_, index) => index + 1)

/** Long enough to scroll: a finger that starts a scroll lights up nothing. */
function Rows() {
  const { group } = useGroupColors()
  return LINES.map((line) => (
    <PressableRow
      accessibilityRole="button"
      key={line}
      onPress={nothing}
      style={[
        groupRow(line === 1, line === LINES.length),
        { backgroundColor: group, justifyContent: 'center', minHeight: 48, padding: GROUP.padding },
      ]}
    >
      <ThemedText style={{ fontSize: 17 }}>{`Row ${line}`}</ThemedText>
    </PressableRow>
  ))
}

const meta = {
  component: Rows,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof Rows>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** The effect reaches past the words. */
export const Link: Story = {
  render: () => (
    <PressableRow accessibilityRole="link" onPress={nothing} style={[LINK_ROOM, { alignSelf: 'center' }]}>
      <ThemedText style={{ fontSize: 16 }}>A link of its own</ThemedText>
    </PressableRow>
  ),
}
