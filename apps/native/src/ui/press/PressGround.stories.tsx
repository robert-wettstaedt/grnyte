import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { useSharedValue } from 'react-native-reanimated'
import { groupRow, useGroupColors } from '../group'
import { GroupPage } from '../group.fixture'
import { PressGround } from './PressGround'

/** On iPhone. Android draws nothing here. */
function Lit() {
  const { group } = useGroupColors()
  return (
    <View style={[groupRow(true, true), { backgroundColor: group, height: 64 }]}>
      <PressGround light={useSharedValue(1)} />
    </View>
  )
}

const meta = {
  component: Lit,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof Lit>
export default meta

export const Held: StoryObj<typeof meta> = {}
