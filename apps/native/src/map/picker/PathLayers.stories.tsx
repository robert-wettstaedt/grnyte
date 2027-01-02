import type { LatLng } from '@grnyte/shared/map/camera'
import type { Meta, StoryObj } from '@storybook/react-native'
import { CRAG, CRAG_CENTRE } from '../markers/fixture'
import { LocationPicker } from './LocationPicker'
import { PathLayers } from './PathLayers'

const [long, lat] = CRAG_CENTRE

/** The picker with a path under a card 120 points high. */
function Drawn({ points }: { points: LatLng[] }) {
  return (
    <LocationPicker
      bottom={120}
      extra={<PathLayers points={points} />}
      hint={{ shown: true, text: 'Move the map and add points along the trail' }}
      location={{
        access: { approximate: false, asked: false, granted: false },
        locate: () => Promise.resolve(false),
        looking: false,
        position: undefined,
        shown: false,
      }}
      onCredits={() => undefined}
      places={CRAG}
      start={{ center: [lat, long - 0.001], zoom: 16 }}
    />
  )
}

const meta = { component: Drawn } satisfies Meta<typeof Drawn>
export default meta
type Story = StoryObj<typeof meta>

export const Path: Story = {
  args: {
    points: [
      [lat - 0.002, long - 0.002],
      [lat - 0.001, long - 0.0012],
      [lat, long - 0.001],
    ],
  },
}
export const Start: Story = { args: { points: [[lat, long - 0.001]] } }
