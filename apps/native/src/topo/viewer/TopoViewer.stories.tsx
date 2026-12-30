import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { withMedia, withMediaOffline } from '../../media/stories.fixture'
import { BarTitle } from '../../media/viewer/bar/BarTitle'
import type { Topo } from '../data/topoQuery'
import { LINES } from '../drawing/stories.fixture'
import { TopoViewer } from './TopoViewer'

const NAMES = ['Arc of the roof', 'Left of it', 'Two hands', '', 'The hard one']
// Square, as the picture the stories load.
const topo = (id: number, more: Partial<Topo> = {}): Topo => ({
  height: 3000,
  id,
  lines: LINES.map((line, index) => ({ ...line, name: NAMES[index], routeId: line.id + 100 })),
  path: '/photo.jpg',
  width: 3000,
  ...more,
})

const meta = {
  args: {
    // In the app the system's bar holds it.
    bar: (title) => <View style={{ alignItems: 'center' }}>{title && <BarTitle {...title} />}</View>,
    found: { block: 'Roof block', topos: [topo(1), topo(2, { height: 4000, width: 3000 }), topo(3, { lines: [] })] },
    gradeOf: (gradeFk) => (gradeFk == null ? DASH : `6${'ABC'[gradeFk % 3]}`),
    onDetails: () => undefined,
    onMap: () => undefined,
    onTopo: () => {},
    topoId: 1,
    types: new Map([
      [101, 'flash'],
      [103, 'attempt'],
    ]),
  },
  component: TopoViewer,
  decorators: [withMedia],
} satisfies Meta<typeof TopoViewer>
export default meta

type Story = StoryObj<typeof meta>

/** Tap a line, its number, a start hold or a row. Drag the header. */
export const Lines: Story = {}
export const ArrivingFromRoute: Story = { args: { route: 103 } }
export const TallPhoto: Story = { args: { topoId: 2 } }
export const NoRoutes: Story = { args: { topoId: 3 } }
export const PhotoMissing: Story = {
  args: { found: { block: 'Roof block', topos: [topo(1, { path: '/fail.jpg' })] } },
  decorators: [withMediaOffline],
}
export const Loading: Story = { args: { found: undefined } }
export const NotFound: Story = { args: { found: null } }
export const TopoGone: Story = { args: { topoId: 9 } }
