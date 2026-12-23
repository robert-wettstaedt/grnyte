import { router } from 'expo-router'
import { layerEntries } from '../map/layers/entries'
import { LayersSheet } from '../map/layers/LayersSheet'
import { useRegionLayers } from '../map/layers/region/useRegionLayers'
import { useMapLayers } from '../map/layers/state'

export default function MapLayersRoute() {
  const { hidden, toggle, view } = useMapLayers()
  return (
    <LayersSheet
      entries={layerEntries(useRegionLayers() ?? [], view)}
      hidden={hidden}
      onClose={router.back}
      onToggle={toggle}
    />
  )
}
