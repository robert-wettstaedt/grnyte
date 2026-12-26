import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { ReactionBar } from '../../feed/reaction/ReactionBar'
import { Bubble } from './Bubble'

const EMPTY = { chips: [], commentCount: 0, eventId: 1, readonly: false, regionFk: 1 }

/** Where a bubble can open: with room on every side, at the start, at the end and at the bottom. */
const meta = {
  args: { children: null, onClose: nothing, open: false },
  component: Bubble,
  render: () => (
    <View style={{ flex: 1, justifyContent: 'space-between', padding: 16 }}>
      {(['flex-start', 'center', 'flex-end', 'center'] as const).map((alignSelf, index) => (
        <View key={index} style={{ alignSelf }}>
          <ReactionBar adds bar={EMPTY} onReact={nothing} />
        </View>
      ))}
    </View>
  ),
} satisfies Meta<typeof Bubble>
export default meta

export const Places: StoryObj<typeof meta> = {}
