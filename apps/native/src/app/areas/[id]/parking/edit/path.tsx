import { SafeAreaProvider } from 'react-native-safe-area-context'
import { PathStep } from '../../../../../areas/parking/PathStep'

export default function ParkingPathRoute() {
  return (
    // Measured here, the insets follow a turn of the phone: the root's do not inside this modal.
    <SafeAreaProvider>
      <PathStep />
    </SafeAreaProvider>
  )
}
