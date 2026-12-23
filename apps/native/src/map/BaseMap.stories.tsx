import { Camera } from '@maplibre/maplibre-react-native'
import type { Meta, StoryObj } from '@storybook/react-native'
import { BaseMap } from './BaseMap'

const meta = { args: { onCredits: () => undefined }, component: BaseMap } satisfies Meta<typeof BaseMap>
export default meta

/** Follows the phone's appearance: switch it to see the dark map. */
export const World: StoryObj<typeof meta> = {}

export const Crag: StoryObj<typeof meta> = {
  args: { children: <Camera initialViewState={{ center: [14.85, 57.005], zoom: 14 }} /> },
}
