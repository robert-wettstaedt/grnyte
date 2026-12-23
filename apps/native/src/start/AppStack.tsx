import { Stack, useSegments } from 'expo-router'
import type { ComponentProps } from 'react'
import { Platform } from 'react-native'
import { SHEET_LOOK } from '../map/sheet/SheetStack'

/** Over the map, which stays in view above it. */
const MAP_SHEET: ComponentProps<typeof Stack.Screen>['options'] = {
  ...SHEET_LOOK,
  presentation: 'formSheet',
  sheetAllowedDetents: [0.4, 0.9],
  sheetGrabberVisible: true,
}

/** The app's screens above the tabs, and how each comes up. */
export function AppStack() {
  const viewing = useSegments().join('/') === 'media/[id]'
  // iOS asks the screen under a transparent modal, so every screen turns light with the viewer. Android has no `auto`.
  const statusBarStyle = Platform.OS === 'ios' ? (viewing ? 'light' : 'auto') : undefined
  return (
    <Stack screenOptions={{ headerShown: false, statusBarStyle }}>
      {/* Transparent, so a drag shows the page behind. */}
      <Stack.Screen
        name="media/[id]"
        options={{
          animation: 'fade',
          headerBackVisible: false,
          headerShown: true,
          headerTintColor: '#fff',
          headerTransparent: true,
          // The viewer is black in both themes.
          headerUserInterfaceStyle: 'dark',
          presentation: 'transparentModal',
          title: '',
        }}
      />
      <Stack.Screen
        name="(modals)"
        options={{ animation: Platform.select({ android: 'slide_from_bottom' }), presentation: 'modal' }}
      />
      <Stack.Screen name="map-layers" options={MAP_SHEET} />
      <Stack.Screen name="map-credits" options={MAP_SHEET} />
      <Stack.Screen name="map-filter" options={{ ...MAP_SHEET, sheetAllowedDetents: [0.5, 1] }} />
    </Stack>
  )
}
