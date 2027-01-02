import type { Meta, StoryObj } from '@storybook/react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { COUNTS, GRADES } from '../../map/explore/filter/fixture'
import { GroupPage } from '../../ui/group.fixture'
import { RouteGrades } from './RouteGrades'

const graded = [...COUNTS.values()].reduce((sum, count) => sum + count, 0)

const meta = {
  args: { countByGrade: COUNTS, grades: GRADES, routeCount: graded, scale: 'FB' },
  component: RouteGrades,
  decorators: [
    (Story) => (
      <GestureHandlerRootView>
        <GroupPage>
          <Story />
        </GroupPage>
      </GestureHandlerRootView>
    ),
  ],
} satisfies Meta<typeof RouteGrades>
export default meta

type Story = StoryObj<typeof meta>

export const Counts: Story = {}
/** The line's longest form: in German the graded part is cut, the title stays whole. */
export const Ungraded: Story = { args: { routeCount: graded + 3 } }
/** Routes, but no bar to draw. */
export const OnlyUngraded: Story = { args: { countByGrade: new Map(), routeCount: 5 } }
export const NoRoutes: Story = { args: { countByGrade: new Map(), routeCount: 0 } }
export const Loading: Story = { args: { grades: [], loading: true } }
