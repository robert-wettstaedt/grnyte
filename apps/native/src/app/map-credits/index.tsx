import { router } from 'expo-router'
import { CreditsSheet } from '../../map/layers/credits/CreditsSheet'
import { useRegionLayers } from '../../map/layers/region/useRegionLayers'
import { SheetBar } from '../../map/sheet/SheetBar'
import { m } from '../../paraglide/messages'

export default function MapCreditsRoute() {
  const credits = (useRegionLayers() ?? []).flatMap(({ attributions }) => attributions ?? [])
  return (
    <>
      <SheetBar onClose={router.back} title={m.map_attribution()} />
      <CreditsSheet credits={credits} />
    </>
  )
}
