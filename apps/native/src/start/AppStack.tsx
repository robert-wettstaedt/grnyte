import { Stack, useSegments } from 'expo-router'
import { useEffect } from 'react'
import { Platform, View } from 'react-native'
import { usePlacesOpen } from '../map/place/places'
import { useMapSheet } from '../map/sheet/useMapSheet'
import { BAR_GROUND } from '../media/viewer/bar/BarFade'
import { showSegments } from '../pages/onTab'

/** The app's screens above the tabs, and how each comes up. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on devices
export function AppStack() {
  const { filter, lists } = useMapSheet()
  const mapModal = {
    animation: Platform.select({ android: 'slide_from_bottom' as const }),
    presentation: 'fullScreenModal',
  } as const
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
      {/* Not among the forms: a drag on the map would pull their sheet down. */}
      <Stack.Screen name="blocks/[id]/location" options={mapModal} />
      <Stack.Screen name="areas/[id]/parking/edit" options={mapModal} />
      <Stack.Screen name="map-layers" options={lists} />
      <Stack.Screen name="map-credits" options={lists} />
      <Stack.Screen name="map-filter" options={filter} />
      {/* No `redirectTo`: a link to it is ignored, and the page being read stays. */}
      <Stack.Protected guard={false}>
        <Stack.Screen name="signed-out" />
      </Stack.Protected>
    </Stack>
  )
}
