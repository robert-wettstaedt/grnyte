import en from '@grnyte/shared/messages/en'
import { router } from 'expo-router'
import { useState } from 'react'
import { Button, Text, useColorScheme, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { openDirections } from '../../handoff/open'
import { useRegionLayers } from '../../map/layers/region/useRegionLayers'
import { useMapLayers } from '../../map/layers/state'
import { MarkerMap } from '../../map/markers/MarkerMap'
import type { Place } from '../../map/markers/places/places'
import { usePlaces } from '../../map/markers/places/usePlaces'

const SHEET = 160
const BAR = 110

/** Temporary: the reader's regions on the map with a stand-in for the detail sheet, until the explore tab shows it
 *  (#1272) and place details open from it (#1291). */
export function MapScreen() {
  const insets = useSafeAreaInsets()
  const dark = useColorScheme() === 'dark'
  const places = usePlaces()
  const regionLayers = useRegionLayers()
  const { hidden, setView } = useMapLayers()
  const [selected, setSelected] = useState<Place>()
  // Metro started with `EXPO_PUBLIC_MAP_AT=<long>,<lat>,<zoom>` starts there: one region is measured that way.
  const [long, lat, zoom] = (process.env.EXPO_PUBLIC_MAP_AT ?? '').split(',').map(Number)
  const blocks = places.filter(({ kind }) => kind === 'block')

  // The map starts on the blocks, so it waits for them. And for the region layers: a layer added later loads the style
  // again.
  if (blocks.length === 0 || regionLayers == null) return <View style={{ flex: 1 }} testID="mapLoading" />
  const longs = blocks.map(({ at }) => at[0])
  const lats = blocks.map(({ at }) => at[1])
  // Selecting keeps the object: a sync that redraws the places must not close the sheet.
  const open = selected && places.find(({ key }) => key === selected.key)

  return (
    <View style={{ flex: 1 }}>
      <MarkerMap
        covered={[insets.top + BAR, 0, SHEET + insets.bottom, 0]}
        hidden={hidden}
        onCredits={() => router.navigate('/map-credits')}
        onLayers={(view) => {
          setView(view)
          router.navigate('/map-layers')
        }}
        onSelect={setSelected}
        places={places}
        regionLayers={regionLayers}
        selected={open}
        view={
          Number.isFinite(zoom)
            ? { center: [long, lat], zoom }
            : {
                bounds: [Math.min(...longs), Math.min(...lats), Math.max(...longs), Math.max(...lats)],
                padding: { bottom: 80, left: 40, right: 40, top: insets.top + BAR },
              }
        }
      />
      <View style={{ gap: 8, left: insets.left + 16, position: 'absolute', top: insets.top + 16 }}>
        {/* The map takes the edge swipe, and the stack has no header. */}
        <Button onPress={() => router.back()} testID="back" title={en.common_back} />
        {open != null && (
          <Button
            onPress={() => openDirections({ lat: open.at[1], long: open.at[0] })}
            testID="directions"
            title={en.common_directions}
          />
        )}
      </View>
      {open != null && (
        <View
          style={{
            backgroundColor: dark ? '#1e293b' : '#ffffff',
            bottom: 0,
            gap: 8,
            height: SHEET + insets.bottom,
            left: 0,
            padding: 16,
            position: 'absolute',
            right: 0,
          }}
          testID="placeSheet"
        >
          <Text
            accessibilityRole="header"
            style={{ color: dark ? '#f1f5f9' : '#1f2937', fontSize: 20, fontWeight: '600' }}
          >
            {open.name}
          </Text>
          <Button onPress={() => setSelected(undefined)} testID="closePlace" title={en.common_close} />
        </View>
      )}
    </View>
  )
}
