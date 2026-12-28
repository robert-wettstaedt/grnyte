import type { Stack } from 'expo-router'
import type { ComponentProps } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import { surfaceOf } from '../place/surface'
import { SHEET_LOOK } from './SheetStack'

type Options = Exclude<ComponentProps<typeof Stack.Screen>['options'], ((...props: never) => unknown) | undefined>

/** Over the map, which stays in view above it. */
const MAP_SHEET: Options = {
  ...SHEET_LOOK,
  presentation: 'formSheet',
  sheetGrabberVisible: true,
  // The router says no for every Android screen, and our patch of the sheets takes that for one that stays.
  unstable_nativeProps: { gestureEnabled: true },
}

/** How the sheets over a map come up, for the stack they are in. */
export function useMapSheet(): { filter: Options; lists: Options } {
  // On a phone held sideways the lower height shows hardly more than the title. iOS fills the screen there by itself.
  // Two heights there too: with another number of them a sheet that stands while the phone turns stops the app.
  const short = surfaceOf(useWindowDimensions()) === 'card' && Platform.OS === 'android'
  return {
    filter: { ...MAP_SHEET, sheetAllowedDetents: short ? [1, 1] : [0.5, 1] },
    lists: { ...MAP_SHEET, sheetAllowedDetents: short ? [0.9, 0.9] : [0.4, 0.9] },
  }
}
