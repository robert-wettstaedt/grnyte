import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PlaceStep } from '../../../../../areas/parking/PlaceStep'

export default function ParkingPlaceRoute() {
  return (
    // Measured here, the insets follow a turn of the phone: the root's do not inside this modal.
    <SafeAreaProvider>
      <PlaceStep />
    </SafeAreaProvider>
  )
}
