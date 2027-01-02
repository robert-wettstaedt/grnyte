import type { Meta, StoryObj } from '@storybook/react-native'
import { ActionButton } from '../../auth/ui/ActionButton'
import { withMedia } from '../../media/stories.fixture'
import { AscentRow } from '../row/AscentRow'
import { noticeOf } from '../screen/notice'
import { anAscent, NOW, photos, renderNote } from '../stories.fixture'
import { AscentList } from './AscentList'
import { routeItems } from './items'

const nothing = () => undefined
const MINE = [anAscent({ climber: 'grace hopper', createdBy: 1, id: 9, type: 'redpoint', uuid: 'm1' })]
const COMMUNITY = [
  anAscent({ files: photos(5), uuid: 'c1' }),
  anAscent({ climber: 'alan turing', id: 2, notes: '', rating: 3, type: 'repeat', uuid: 'c2' }),
  anAscent({
    climber: null,
    gradeFk: undefined,
    id: 3,
    rating: undefined,
    type: 'attempt',
    uuid: 'c3',
  }),
]

const meta = {
  args: {
    items: routeItems(MINE, COMMUNITY),
    lead: 'avatar',
    renderRow: (ascent, { first, last }) => (
      <AscentRow
        actions={ascent.createdBy === 1 ? ['edit', 'delete'] : ['report']}
        ascent={ascent}
        expanded={ascent.uuid === 'm1'}
        first={first}
        gradeOf={() => '7A'}
        imperial={false}
        last={last}
        now={NOW}
        onAction={nothing}
        onClimber={nothing}
        onMedia={nothing}
        onToggle={nothing}
        renderNote={renderNote}
      />
    ),
  },
  component: AscentList,
  decorators: [withMedia],
} satisfies Meta<typeof AscentList>
export default meta
type Story = StoryObj<typeof meta>

export const Both: Story = {}
export const OnlyOwn: Story = { args: { items: routeItems(MINE, []) } }
export const OnlyOthers: Story = { args: { items: routeItems([], COMMUNITY) } }
export const Loading: Story = { args: { items: [], loading: true } }
const without = (page: Partial<Parameters<typeof noticeOf>[0]>): Story => ({
  args: {
    items: [],
    notice: noticeOf({
      filter: 'all',
      onRetry: nothing,
      onShowAll: nothing,
      others: false,
      state: 'empty',
      what: 'route',
      ...page,
    }),
  },
})
export const None: Story = without({})
export const NoneOfThisType: Story = without({ filter: 'redpoint', others: true })
export const NotDownloaded: Story = without({ state: 'notDownloaded' })
export const Failed: Story = without({ state: 'failed' })
export const RouteNotFound: Story = without({ state: 'notFound' })
/** A link to a row far down the list: it shows without a touch. */
export const LinkedFarDown: Story = {
  args: {
    items: routeItems(
      MINE,
      Array.from({ length: 40 }, (_, index) =>
        anAscent({
          climber: `climber ${index + 1}`,
          id: index + 10,
          notes: index % 3 === 0 ? 'Great line.' : '',
          uuid: `f${index + 1}`,
        }),
      ),
    ),
    scrollTo: 'f36',
  },
}
const part = (label: string) => ({
  element: <ActionButton inline label={label} onPress={nothing} outlined testID={label} />,
  key: label,
})
export const FooterParts: Story = { args: { footer: [part('Show more'), part('Another part')] } }
/** The notice takes only its own room, and the part follows. */
export const NoticeAndPart: Story = { ...None, args: { ...None.args, footer: [part('A part below')] } }
