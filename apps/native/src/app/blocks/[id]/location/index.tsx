import { SafeAreaProvider } from 'react-native-safe-area-context'
import { BlockMove } from '../../../../blocks/form/BlockMove'

export default function BlockMoveRoute() {
  return (
    // Measured here, the insets follow a turn of the phone: the root's do not inside this modal.
    <SafeAreaProvider>
      <BlockMove />
    </SafeAreaProvider>
  )
}
