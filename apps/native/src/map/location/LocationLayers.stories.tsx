import { Camera } from '@maplibre/maplibre-react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { BaseMap } from '../BaseMap'
import type { Position } from './features'
import { LocationLayers } from './LocationLayers'

const AT: [number, number] = [14.85, 57.005]

function Located({ zoom = 16, ...position }: Omit<Position, 'at'> & { zoom?: number }) {
  return (
    <BaseMap drawn={<LocationLayers position={{ ...position, at: AT }} />} onCredits={() => undefined}>
      <Camera initialViewState={{ center: AT, zoom }} />
    </BaseMap>
  )
}

const meta = { args: { accuracy: 25, approximate: false }, component: Located } satisfies Meta<typeof Located>
export default meta
type Story = StoryObj<typeof meta>

/** Looking east. */
export const Heading: Story = { args: { heading: 90 } }
/** No compass answer yet: the dot alone. */
export const NoHeading: Story = {}
/** No position for a while: grey, and no cone. */
export const Stale: Story = { args: { heading: 90, stale: true } }
/** Only an approximate location is allowed: the circle alone. */
export const Approximate: Story = { args: { accuracy: 1500, approximate: true, heading: 90, zoom: 12 } }
