import { Stack } from 'expo-router'
import { backBar } from '../../../button/backBar'
import { pillScreen } from '../../../ui/pill/screen/pillScreen'

export default function TabStack() {
  return <Stack screenLayout={pillScreen} screenOptions={backBar} />
}
