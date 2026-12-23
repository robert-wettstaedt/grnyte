import { router } from 'expo-router'
import { layerEntries } from '../../map/layers/entries'
import { LayersSheet } from '../../map/layers/LayersSheet'
import { useRegionLayers } from '../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../map/layers/state'
import { SheetBar } from '../../map/sheet/SheetBar'
import { m } from '../../paraglide/messages'

export default function MapLayersRoute() {
  const { hidden, toggle, view } = useMapLayers()
  return (
    <>
      <SheetBar onClose={router.back} title={m.map_layers()} />
      <LayersSheet entries={layerEntries(useRegionLayers() ?? [], view)} hidden={hidden} onToggle={toggle} />
    </>
  )
}
