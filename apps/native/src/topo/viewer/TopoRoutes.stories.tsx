import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { TopoRoutes } from './TopoRoutes'
import type { ListedRoute } from './view'

const route = (number: number, name = `Route ${number}`): ListedRoute => ({
  gradeFk: number * 3,
  id: number,
  name,
  number,
  points: [],
  routeId: number,
  topType: 'top',
})

const meta = {
  args: {
    empty: false,
    gradeOf: (gradeFk) => (gradeFk == null ? DASH : `6${'ABC'[gradeFk % 3]}`),
    loading: false,
    marked: undefined,
    onDetails: () => undefined,
    onMap: () => undefined,
    onPress: () => undefined,
    padding: 0,
    routes: [route(1), route(2, ''), route(3)],
    types: new Map([[2, 'redpoint']]),
  },
  component: TopoRoutes,
} satisfies Meta<typeof TopoRoutes>
export default meta

type Story = StoryObj<typeof meta>

export const Routes: Story = {}
export const Marked: Story = { args: { marked: 3 } }
/** The marked one is far down, and scrolled to. */
export const MarkedFarDown: Story = {
  args: { marked: 28, routes: Array.from({ length: 30 }, (_, at) => route(at + 1)) },
}
export const NoLines: Story = { args: { empty: true, routes: [] } }
