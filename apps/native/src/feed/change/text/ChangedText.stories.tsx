import type { MarkdownReference } from '@grnyte/shared/markdown/remark-references'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { useSheetGroupColors } from '../../../ui/group'
import { cardOf } from '../../entry/stories.fixture'
import type { FeedEntity } from '../../rows/entity'
import { changeOf } from '../changed'
import { ChangedText } from './ChangedText'
import { textOf, type TextChange } from './runs'

/** The change as the shared rule makes it, from the texts before and after an edit. */
const edit = (oldValue?: string, newValue?: string, references: MarkdownReference[] = []) => {
  const changes = [{ columnName: 'description', newValue, objectId: undefined, objectType: undefined, oldValue }]
  const { changed = [] } = cardOf<FeedEntity>({ changes, objectId: 1, objectType: 'route', verb: 'update' })
  return textOf(changeOf(changed[0].lines[0]) as TextChange, references)
}
const sector = (path: string, place: string) =>
  `The sector lies on the sunny side of the hill, about twenty minutes from the village. Cross the bridge, leave the path at the second bend and follow the ${path} uphill until the blocks show between the trees. The first block has the easiest routes and a flat landing. The steep ones stand further up, in the shade, and stay cold until noon. After rain the lower blocks need two days to dry, the upper ones are fine after a few hours. Please park at the ${place} only, the road to the farm has to stay free at all times. Take your rubbish with you, and keep dogs on the lead in spring.`

const meta = {
  args: {
    shown: edit(
      'Sit start on the left edge, then up the arete to the good hold.',
      'Sit start on the low right edge, then up the arete to the good hold. The landing is uneven, bring two pads.',
    ),
  },
  component: ChangedText,
  decorators: [
    (Story) => {
      const { group } = useSheetGroupColors()
      return (
        <View style={{ backgroundColor: group, padding: 20 }}>
          <Story />
        </View>
      )
    },
  ],
} satisfies Meta<typeof ChangedText>
export default meta
type Story = StoryObj<typeof meta>

export const Short: Story = {}
export const Long: Story = { args: { shown: edit(sector('dry stream', 'church'), sector('wooden fence', 'station')) } }
export const Added: Story = { args: { shown: edit(undefined, 'Bring a brush, the top is mossy.') } }
export const Removed: Story = { args: { shown: edit('Bring a brush, the top is mossy.') } }
export const Rewritten: Story = {
  args: {
    shown: edit(
      'Start on the left side of the arete and follow the good holds.',
      'A hard slab for small feet, best tried when it is cold.',
    ),
  },
}
export const Paragraphs: Story = {
  args: {
    shown: edit(
      'Start low.\n\nThe top is mossy.\n- one pad\n- a brush',
      'Start low.\n\nThe top is clean.\n- two pads\n\nMind the step.',
    ),
  },
}
/** Swapped, unchanged, deleted, unavailable and on its way. */
export const Names: Story = {
  args: {
    shown: edit(
      'Start as for !routes:1!, on the left of !blocks:3!. Not !routes:4!, not !areas:5!, and **ask** !users:7!.',
      'Start as for !routes:2!, on the left of !blocks:3!. Not !routes:4!, not !areas:5!, and **ask** !users:8!.',
      [
        { id: 1, name: 'Big Wall links', type: 'routes' },
        { id: 2, name: 'Big Wall rechts', type: 'routes' },
        { id: 3, name: 'Nordblock', type: 'blocks' },
        { id: 4, missing: true, name: '', type: 'routes' },
        { id: 5, missing: true, name: '', type: 'areas', unavailable: true },
        { id: 7, name: 'anna', type: 'users' },
      ],
    ),
  },
}
