import { Stack, useSegments } from 'expo-router'
import { useEffect, type ComponentProps } from 'react'
import { Platform, useWindowDimensions, View } from 'react-native'
import { usePlacesOpen } from '../map/place/places'
import { surfaceOf } from '../map/place/surface'
import { SHEET_LOOK } from '../map/sheet/SheetStack'
import { BAR_GROUND } from '../media/viewer/bar/BarFade'
import { showSegments } from '../pages/onTab'

/** Over the map, which stays in view above it. */
const MAP_SHEET: ComponentProps<typeof Stack.Screen>['options'] = {
  ...SHEET_LOOK,
  presentation: 'formSheet',
  sheetGrabberVisible: true,
  // The router says no for every Android screen, and our patch of the sheets takes that for one that stays.
  unstable_nativeProps: { gestureEnabled: true },
}

/** The app's screens above the tabs, and how each comes up. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function AppStack() {
  // On a phone held sideways the lower height shows hardly more than the title. iOS fills the screen there by itself.
  // Two heights there too: with another number of them a sheet that stands while the phone turns stops the app.
  const short = surfaceOf(useWindowDimensions()) === 'card' && Platform.OS === 'android'
  const lists = { ...MAP_SHEET, sheetAllowedDetents: short ? [0.9, 0.9] : [0.4, 0.9] }
  const segments = useSegments()
  // A page opened from here on goes onto the tab that shows.
  useEffect(() => showSegments(segments), [segments])
  const viewing = ['blocks/[id]/topos/[topoId]', 'media/[id]'].includes(segments.join('/'))
  // iOS asks the screen under a transparent modal, so every screen turns light with the viewer. Android has no `auto`.
  const statusBarStyle = Platform.OS === 'ios' ? (viewing ? 'light' : 'auto') : undefined
  return (
    <Stack
      screenOptions={{ headerShown: false, statusBarStyle }}
      unstable_nativeProps={{ onFinishTransitioning: usePlacesOpen().settled }}
    >
      {/* The empty first page over the tabs: it goes, or they take its place, without a transition. */}
      <Stack.Screen name="(tabs)" options={{ animation: 'none' }} />
      <Stack.Screen name="index" options={{ animation: 'none' }} />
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
      {/* The system's header, over the page: an enlarged photo shows behind it. */}
      <Stack.Screen
        name="blocks/[id]/topos/[topoId]"
        options={{
          headerBackButtonDisplayMode: 'minimal',
          headerBackground: () => <View style={BAR_GROUND} />,
          headerShown: true,
          headerTintColor: '#fff',
          headerTransparent: true,
          // Black in both themes.
          headerUserInterfaceStyle: 'dark',
          title: '',
        }}
      />
      <Stack.Screen
        name="(modals)"
        options={{ animation: Platform.select({ android: 'slide_from_bottom' }), presentation: 'modal' }}
      />
      <Stack.Screen name="map-layers" options={lists} />
      <Stack.Screen name="map-credits" options={lists} />
      <Stack.Screen name="map-filter" options={{ ...MAP_SHEET, sheetAllowedDetents: short ? [1, 1] : [0.5, 1] }} />
      {/* No `redirectTo`: a link to it is ignored, and the page being read stays. */}
      <Stack.Protected guard={false}>
        <Stack.Screen name="signed-out" />
      </Stack.Protected>
    </Stack>
  )
}
