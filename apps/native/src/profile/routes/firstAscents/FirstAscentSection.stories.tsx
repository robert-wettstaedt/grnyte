import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { withMedia } from '../../../media/stories.fixture'
import { gradesOf } from '../../../route/gradesOf.fixture'
import { GroupPage } from '../../../ui/group.fixture'
import { SHOWN } from '../RouteCard'
import { ROUTES } from '../routes.fixture'
import { FirstAscentSection } from './FirstAscentSection'
import { placeLine } from './section'

/** The latest year first, and the last ones without a year. */
const YEARS = ROUTES.map(({ id }) => ({ id, year: id < 7 ? 2026 - id : null }))

const meta = {
  args: {
    count: ROUTES.length,
    detailOf: placeLine(YEARS),
    failed: false,
    gradeOf: gradesOf({ 16: '6C+', 19: '7A', 21: '8A' }),
    loading: false,
    onAll: () => undefined,
    onOpen: () => undefined,
    onRetry: () => undefined,
    routes: ROUTES.slice(0, SHOWN),
    types: new Map([
      [0, 'flash' as const],
      [1, 'redpoint' as const],
      [3, 'attempt' as const],
    ]),
  },
  component: FirstAscentSection,
  decorators: [
    (Story) => (
      <ScrollView>
        <GroupPage>
          <Story />
        </GroupPage>
      </ScrollView>
    ),
    withMedia,
  ],
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof FirstAscentSection>
export default meta
type Story = StoryObj<typeof meta>

/** More than six: the last row leads to all of them. */
export const MoreThanSix: Story = {}
/** The last two have no year. */
export const Few: Story = { args: { count: 3, routes: ROUTES.slice(6) } }
/** The routes are on their way: as many placeholders as rows will come. */
export const Loading: Story = { args: { loading: true, routes: [] } }
export const Failed: Story = { args: { failed: true, routes: [] } }
const LONG = {
  name: 'Die lange Traverse unter dem großen Dach',
  places: ['Nördlicher Teutoburger Wald', 'Dörenther Klippen'],
}
export const LongNames: Story = {
  args: { count: 2, routes: ROUTES.slice(0, 2).map((route) => ({ ...route, ...LONG })) },
}
