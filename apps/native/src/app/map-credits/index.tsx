import { CreditsSheet } from '../../map/layers/credits/CreditsSheet'
import { useRegionLayers } from '../../map/layers/region/useRegionLayers'
import { SheetPage } from '../../map/sheet/SheetPage'
import { m } from '../../paraglide/messages'

export default function MapCreditsRoute() {
  const credits = (useRegionLayers() ?? []).flatMap(({ attributions }) => attributions ?? [])
  return (
    <SheetPage title={m.map_attribution()}>
      <CreditsSheet credits={credits} />
    </SheetPage>
  )
}
