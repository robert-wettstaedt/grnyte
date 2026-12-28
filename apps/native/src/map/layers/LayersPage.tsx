import { m } from '../../paraglide/messages'
import { SheetPage } from '../sheet/SheetPage'
import { layerEntries } from './entries'
import { LayersSheet } from './LayersSheet'
import { useRegionLayers } from './region/useRegionLayers'
import { useMapLayers } from './state'

/** The map's layers. `onClose` for a map that is a page of a form: Explore's sheets close by themselves. */
export function LayersPage({ onClose }: { onClose?: () => void }) {
  const { hidden, toggle, view } = useMapLayers()
  return (
    <SheetPage onClose={onClose} title={m.map_layers()}>
      <LayersSheet entries={layerEntries(useRegionLayers() ?? [], view)} hidden={hidden} onToggle={toggle} />
    </SheetPage>
  )
}
