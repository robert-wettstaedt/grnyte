import { Stack } from 'expo-router'
import { Platform, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { backBar } from '../../../button/backBar'
import { pillScreen } from '../../../ui/pill/screen/pillScreen'
import { SHEET_LOOK } from '../../sheet/SheetStack'
import { usePlacesOpen } from '../places'
import { HALF, lowest } from '../surface'

/** The map, and over it the sheet of an open place. */
export function PlaceSheetStack() {
  const { header, onRise, rest, setMoving, setRest, settled, sheet } = usePlacesOpen()
  const { height } = useWindowDimensions()
  const { bottom, left, top } = useSafeAreaInsets()
  return (
    <Stack screenLayout={pillScreen} screenOptions={backBar} unstable_nativeProps={{ onFinishTransitioning: settled }}>
      <Stack.Screen name="index" />
      <Stack.Screen
        listeners={{
          sheetDetentChange: ({ data }: { data: { index: number; stable: boolean } }) => {
            setMoving(!data.stable)
            if (data.stable) setRest(data.index)
          },
          transitionStart: ({ data }: { data: { closing: boolean } }) => {
            if (!data.closing) onRise()
          },
        }}
        name="place"
        options={{
          ...SHEET_LOOK,
          // Never dragged away: at its lowest the header stays.
          gestureEnabled: false,
          headerShown: false,
          presentation: 'formSheet',
          sheetAllowedDetents: [lowest(header, { bottom, height, left, top }, Platform.OS), 0.5, 1],
          sheetGrabberVisible: true,
          sheetInitialDetentIndex: rest,
          sheetLargestUndimmedDetentIndex: HALF,
          unstable_nativeProps: { sheetRef: sheet },
        }}
      />
    </Stack>
  )
}
