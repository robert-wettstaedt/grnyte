import { router } from 'expo-router'
import { m } from '../paraglide/messages'
import { RoundButton } from './RoundButton'

/** Android's way one page back, on the ground of the app's other bar buttons: the system's arrow has none. */
export const BackButton = ({ label = m.common_back() }: { label?: string }) => (
  <RoundButton flat icon="arrow-left" label={label} onPress={() => router.back()} testID="back" />
)
