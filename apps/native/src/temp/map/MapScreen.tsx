import en from '@grnyte/shared/messages/en'
import { Camera } from '@maplibre/maplibre-react-native'
import { router } from 'expo-router'
import { Button, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { openDirections } from '../../handoff/open'
import { BaseMap } from '../../map/BaseMap'

const SPOT = { lat: 57.005, long: 14.85 }

/** Temporary: the base map with a directions handoff, until the explore tab shows it (#1272). */
export function MapScreen() {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1 }}>
      <BaseMap>
        <Camera initialViewState={{ center: [SPOT.long, SPOT.lat], zoom: 13 }} />
      </BaseMap>
      <View style={{ gap: 8, left: insets.left + 16, position: 'absolute', top: insets.top + 16 }}>
        {/* The map takes the edge swipe, and the stack has no header. */}
        <Button onPress={() => router.back()} testID="back" title={en.common_back} />
        <Button onPress={() => openDirections(SPOT)} testID="directions" title={en.common_directions} />
      </View>
    </View>
  )
}
