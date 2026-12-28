import { m } from '../../../paraglide/messages'
import { SheetPage } from '../../sheet/SheetPage'
import { useRegionLayers } from '../region/useRegionLayers'
import { CreditsSheet } from './CreditsSheet'

/** Whose data the map shows. `onClose` as at `LayersPage`. */
export function CreditsPage({ onClose }: { onClose?: () => void }) {
  const credits = (useRegionLayers() ?? []).flatMap(({ attributions }) => attributions ?? [])
  return (
    <SheetPage onClose={onClose} title={m.map_attribution()}>
      <CreditsSheet credits={credits} />
    </SheetPage>
  )
}
