import { Stack } from 'expo-router'
import { MAP_PAGE } from '../../../../blocks/form/location/page'
import { useMapSheet } from '../../../../map/sheet/useMapSheet'

/** The map that moves a block, and its own sheets. */
export default function BlockMoveLayout() {
  const { lists } = useMapSheet()
  return (
    <Stack>
      <Stack.Screen name="index" options={MAP_PAGE} />
      <Stack.Screen name="layers" options={{ ...lists, headerShown: false }} />
      <Stack.Screen name="credits" options={{ ...lists, headerShown: false }} />
    </Stack>
  )
}
