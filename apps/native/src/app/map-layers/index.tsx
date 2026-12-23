import { layerEntries } from '../../map/layers/entries'
import { LayersSheet } from '../../map/layers/LayersSheet'
import { useRegionLayers } from '../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../map/layers/state'
import { SheetPage } from '../../map/sheet/SheetPage'
import { m } from '../../paraglide/messages'

export default function MapLayersRoute() {
  const { hidden, toggle, view } = useMapLayers()
  return (
    <SheetPage title={m.map_layers()}>
      <LayersSheet entries={layerEntries(useRegionLayers() ?? [], view)} hidden={hidden} onToggle={toggle} />
    </SheetPage>
  )
}
