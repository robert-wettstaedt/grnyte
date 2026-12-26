import { withOwnEmoji } from '@grnyte/shared/entities/feed/reaction/chips'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { useTheme } from '../../theme/useTheme'
import { ReactionBar } from './ReactionBar'

const people = (count: number) => Array.from({ length: count }, (_, index) => `Climber ${index + 1}`)
const chip = (emoji: string, count = 1, mine = false) => ({ count, emoji, mine, names: people(count) })
const barOf = (...chips: ReturnType<typeof chip>[]) => ({
  chips,
  commentCount: 0,
  eventId: 1,
  readonly: false,
  regionFk: 1,
})

/** Keeps what is tapped. */
function Kept({ adds, bar }: ComponentProps<typeof ReactionBar>) {
  const [chips, setChips] = useState(bar.chips)
  return (
    <ReactionBar
      adds={adds}
      bar={{ ...bar, chips }}
      onReact={(emoji) => setChips((before) => withOwnEmoji(before, emoji, 'Ada'))}
    />
  )
}

const meta = {
  args: { adds: true, bar: barOf(), onReact: nothing },
  component: ReactionBar,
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
  render: (args) => <Kept {...args} />,
} satisfies Meta<typeof ReactionBar>
export default meta
type Story = StoryObj<typeof meta>

export const Nobody: Story = {}
export const One: Story = { args: { bar: barOf(chip('🔥', 2)) } }
export const Own: Story = { args: { bar: barOf(chip('🔥', 3), chip('💪', 1, true)) } }
/** Two rows on a phone, one emoji that is not among the five, and people enough to scroll. */
export const Many: Story = {
  args: {
    bar: barOf(chip('🔥', 128), chip('👍', 14), chip('💪', 9, true), chip('🤔', 3), chip('👎'), chip('🎉', 2)),
  },
}
export const ReadOnly: Story = { args: { bar: { ...barOf(chip('🔥', 14), chip('💪', 2)), readonly: true } } }
/** Three names near the longest there can be, which only scroll with large text. */
export const LongNames: Story = {
  args: {
    bar: barOf({
      ...chip('🔥', 3),
      names: [
        'maximiliane-von-der-hohen-felswand-2026',
        'the-one-who-never-lets-go-of-the-crimps',
        'bartholomaeus.from.the.southern.sector',
      ],
    }),
  },
}
/** A name that has not arrived. */
export const NameOnItsWay: Story = { args: { bar: barOf({ ...chip('🔥', 2), names: ['Mira', ''] }) } }
