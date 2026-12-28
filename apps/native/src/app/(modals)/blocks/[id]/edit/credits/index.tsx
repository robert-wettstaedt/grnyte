import { useRouter } from 'expo-router'
import { CreditsPage } from '../../../../../../map/layers/credits/CreditsPage'

export default function LocationCreditsRoute() {
  return <CreditsPage onClose={useRouter().back} />
}
