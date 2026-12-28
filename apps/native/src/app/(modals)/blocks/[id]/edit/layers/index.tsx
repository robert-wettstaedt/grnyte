import { useRouter } from 'expo-router'
import { LayersPage } from '../../../../../../map/layers/LayersPage'

export default function LocationLayersRoute() {
  return <LayersPage onClose={useRouter().back} />
}
