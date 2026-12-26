import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { withMedia } from '../../media/stories.fixture'
import { GroupPage } from '../../ui/group.fixture'
import { anAscent, NOW, photos, renderNote } from '../stories.fixture'
import { AscentRow } from './AscentRow'

const nothing = () => undefined
const LONG =
  'Tried it three sessions in a row. The left heel is the key, and the crimp only holds when it is cold.\n\nSecond day: skin gone, but the top out is easier than it looks from below.'

const meta = {
  args: {
    actions: ['report'],
    ascent: anAscent(),
    expanded: false,
    first: true,
    gradeOf: () => '7A',
    imperial: false,
    last: true,
    now: NOW,
    onAction: nothing,
    onClimber: nothing,
    onMedia: nothing,
    onToggle: nothing,
    renderNote,
  },
  component: AscentRow,
  decorators: [
    withMedia,
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof AscentRow>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
/** Opens and closes on a tap, for the motion. */
export const Toggles: Story = {
  args: { ascent: anAscent({ files: photos(6), notes: LONG }) },
  render: function Toggles(args) {
    const [expanded, setExpanded] = useState(false)
    return <AscentRow {...args} expanded={expanded} onToggle={() => setExpanded(!expanded)} />
  },
}
export const Between: Story = { args: { first: false, last: false } }
export const Open: Story = { args: { expanded: true } }
export const OwnOpen: Story = { args: { actions: ['edit', 'delete'], expanded: true } }
export const OpenWithoutActions: Story = { args: { actions: [], expanded: true } }
export const Linked: Story = { args: { expanded: true, highlight: true } }
export const Redpoint: Story = { args: { ascent: anAscent({ type: 'redpoint' }) } }
export const Attempt: Story = { args: { ascent: anAscent({ gradeFk: undefined, rating: undefined, type: 'attempt' }) } }
export const Repeat: Story = { args: { ascent: anAscent({ type: 'repeat' }) } }
export const NoNote: Story = { args: { ascent: anAscent({ notes: '' }) } }
export const Bare: Story = {
  args: {
    ascent: anAscent({ gradeFk: undefined, humidity: undefined, notes: '', rating: undefined, temperature: undefined }),
    expanded: true,
  },
}
export const LongNote: Story = { args: { ascent: anAscent({ notes: LONG }) } }
export const LongNoteOpen: Story = { args: { ascent: anAscent({ notes: LONG }), expanded: true } }
export const Photos: Story = { args: { ascent: anAscent({ files: photos(2) }) } }
export const ManyPhotos: Story = { args: { ascent: anAscent({ files: photos(6) }) } }
export const PhotosOpen: Story = { args: { ascent: anAscent({ files: photos(6) }), expanded: true } }
export const WaitingToUpload: Story = {
  args: { actions: ['edit', 'delete'], ascent: anAscent({ id: -1, pending: true }), expanded: true },
}
export const FormerMember: Story = { args: { ascent: anAscent({ climber: null }) } }
export const NameNotArrived: Story = { args: { ascent: anAscent({ climber: undefined }) } }
export const LongName: Story = {
  args: { ascent: anAscent({ climber: 'a climber with a very long name that does not fit the line' }) },
}
