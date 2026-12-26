import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { nothing } from '../../../auth/story.harness'
import { FILES, withMedia } from '../../../media/stories.fixture'
import { useTheme } from '../../../theme/useTheme'
import { useGroupColors } from '../../../ui/group'
import { GroupPage } from '../../../ui/group.fixture'
import { renderNote } from '../../stories.fixture'
import { OpeningRow } from './OpeningRow'

const LONG =
  'Left heel high, then no hesitation at the lip. The last move is easier than it looks once you trust the foot, and the crimp stays dry even after rain.'

const meta = {
  args: {
    expanded: false,
    files: [],
    first: true,
    ground: '',
    head: null,
    label: 'First line',
    last: true,
    leading: null,
    leadingWidth: 24,
    onMedia: nothing,
    onToggle: nothing,
    renderNote,
  },
  component: OpeningRow,
  decorators: [
    withMedia,
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
  render: function Row(args) {
    const { fill, text } = useTheme()
    const { group } = useGroupColors()
    const [expanded, setExpanded] = useState(args.expanded)
    return (
      <OpeningRow
        {...args}
        expanded={expanded}
        ground={group}
        head={<Text style={{ color: text, fontSize: 16, lineHeight: 24 }}>First line</Text>}
        leading={<View style={{ backgroundColor: fill, height: 24 }} />}
        onToggle={() => setExpanded(!expanded)}
      />
    )
  },
} satisfies Meta<typeof OpeningRow>
export default meta
type Story = StoryObj<typeof meta>

export const CutNote: Story = { args: { note: LONG } }
export const Everything: Story = { args: { files: FILES, foot: <Text>Only when open</Text>, note: LONG } }
export const Open: Story = { args: { expanded: true, files: FILES, foot: <Text>Only when open</Text>, note: LONG } }
/** Nothing more to show: no arrow and no press. */
export const Plain: Story = { args: { note: 'One hang.' } }
