import { Stack } from 'expo-router'
import { pillScreen } from '../../../ui/pill/screen/pillScreen'

export default function TabStack() {
  return (
    <Stack screenLayout={pillScreen}>
      <Stack.Screen name="index" />
      {/* Temporary, to check that a place sheet hides the bar: #1272 builds the map sheet. */}
      <Stack.Screen name="place" options={{ presentation: 'formSheet', sheetAllowedDetents: [0.5, 1] }} />
    </Stack>
  )
}
