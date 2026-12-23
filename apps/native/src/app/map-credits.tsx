import { router } from 'expo-router'
import { CreditsSheet } from '../map/layers/credits/CreditsSheet'
import { useRegionLayers } from '../map/layers/region/useRegionLayers'

export default function MapCreditsRoute() {
  const credits = (useRegionLayers() ?? []).flatMap(({ attributions }) => attributions ?? [])
  return <CreditsSheet credits={credits} onClose={router.back} />
}
