import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { withMedia } from '../../media/stories.fixture'
import { gradesOf } from '../../route/gradesOf.fixture'
import { GroupPage } from '../../ui/group.fixture'
import { anAscent, photos, renderNote } from '../stories.fixture'
import type { LogbookAscent } from './ascent'
import { LogbookRow } from './LogbookRow'

const nothing = () => undefined
const LONG =
  'Tried it three sessions in a row. The left heel is the key, and the crimp only holds when it is cold.\n\nSecond day: skin gone, but the top out is easier than it looks from below.'
const ROUTE = { gradeFk: 19, id: 5, name: 'Morning Traverse', places: ['North Forest', 'Block 4'], rating: 3 }
const NOTHING_GIVEN = { gradeFk: undefined, humidity: undefined, notes: '', rating: undefined, temperature: undefined }

const logged = ({
  route,
  ...ascent
}: Partial<Omit<LogbookAscent, 'route'>> & { route?: Partial<LogbookAscent['route']> } = {}) => ({
  ...anAscent(ascent),
  route: { ...ROUTE, ...route },
})

const meta = {
  args: {
    actions: ['edit', 'delete'],
    ascent: logged(),
    expanded: false,
    first: true,
    gradeOf: gradesOf({ 16: '6C+', 19: '7A' }),
    imperial: false,
    last: true,
    onAction: nothing,
    onMedia: nothing,
    onRoute: nothing,
    onToggle: nothing,
    renderNote,
  },
  component: LogbookRow,
  decorators: [
    withMedia,
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof LogbookRow>
export default meta
type Story = StoryObj<typeof meta>

export const Closed: Story = {}
export const Open: Story = { args: { expanded: true } }
/** A day of three. Each opens and closes on a tap, for the motion. */
export const Day: Story = {
  render: function Day(args) {
    const [open, setOpen] = useState<string>()
    const day = [
      logged({ files: photos(6), notes: LONG, uuid: 'a' }),
      logged({
        ...NOTHING_GIVEN,
        id: 2,
        route: { gradeFk: 16, name: 'Left Heel', rating: 2 },
        type: 'attempt',
        uuid: 'b',
      }),
      logged({
        id: -1,
        pending: true,
        route: { name: 'Riss', places: ['Chironico', 'Nordblock'] },
        type: 'redpoint',
        uuid: 'c',
      }),
    ]
    return (
      <>
        {day.map((ascent, index) => (
          <LogbookRow
            {...args}
            ascent={ascent}
            expanded={ascent.uuid === open}
            first={index === 0}
            key={ascent.uuid}
            last={index === day.length - 1}
            onToggle={() => setOpen((last) => (last === ascent.uuid ? undefined : ascent.uuid))}
          />
        ))}
      </>
    )
  },
}
export const Redpoint: Story = { args: { ascent: logged({ type: 'redpoint' }) } }
export const Attempt: Story = { args: { ascent: logged({ type: 'attempt' }) } }
export const Repeat: Story = { args: { ascent: logged({ type: 'repeat' }) } }
export const NoOpinionOpen: Story = {
  args: { ascent: logged({ gradeFk: undefined, rating: undefined }), expanded: true },
}
/** Nothing more to show: no arrow, and a tap does nothing. */
export const Bare: Story = { args: { actions: [], ascent: logged(NOTHING_GIVEN) } }
export const Ungraded: Story = { args: { ascent: logged({ route: { gradeFk: undefined, rating: undefined } }) } }
export const Unnamed: Story = { args: { ascent: logged({ route: { name: '' } }) } }
export const NoPlace: Story = { args: { ascent: logged({ route: { places: [] } }) } }
export const LongTexts: Story = {
  args: {
    ascent: logged({
      pending: true,
      route: {
        name: 'Die sehr lange Kante am nördlichen Ende des Sektors',
        places: ['Der ganze lange Hang über dem Fluss', 'Block neben dem alten Wanderweg'],
      },
    }),
  },
}
export const LongNote: Story = { args: { ascent: logged({ notes: LONG }) } }
export const LongNoteOpen: Story = { args: { ascent: logged({ notes: LONG }), expanded: true } }
export const Photos: Story = { args: { ascent: logged({ files: photos(6) }) } }
export const PhotosOpen: Story = { args: { ascent: logged({ files: photos(6) }), expanded: true } }
export const WaitingToUpload: Story = { args: { ascent: logged({ id: -1, pending: true }) } }
export const WaitingToUploadOpen: Story = { args: { ascent: logged({ id: -1, pending: true }), expanded: true } }
