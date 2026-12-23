import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { layerEntries, type LayerView } from './entries'
import { LayersSheet } from './LayersSheet'
import { toggled } from './state'

const layer = (name: string, extra: Partial<MapLayer> = {}) =>
  ({ name, type: 'template', url: `https://example.test/${name}`, ...extra }) as MapLayer
const TYROL: LayerView = { bounds: [11, 47, 11.1, 47.1], zoom: 14 }

function Sheet({ layers, off = [] }: { layers: MapLayer[]; off?: string[] }) {
  const [hidden, setHidden] = useState<ReadonlySet<string>>(new Set(off))
  return (
    <LayersSheet
      entries={layerEntries(layers, TYROL)}
      hidden={hidden}
      onClose={() => undefined}
      onToggle={(key) => setHidden(toggled(hidden, key))}
    />
  )
}

const meta = { component: Sheet } satisfies Meta<typeof Sheet>
export default meta
type Story = StoryObj<typeof meta>

export const NoRegionLayers: Story = { args: { layers: [] } }
export const InView: Story = { args: { layers: [layer('Tyrol relief')], off: ['osm'] } }
export const InAndOutOfView: Story = {
  args: {
    layers: [
      layer('Tyrol relief', { bounds: [10.08, 46.62, 13.03, 47.78] }),
      layer('Bavaria relief', { bounds: [8.9, 47.2, 13.9, 50.6], minZoom: 16 }),
      layer('Digital terrain model, hillshade from the north-west / Schummerung Oberösterreich'),
    ],
  },
}
