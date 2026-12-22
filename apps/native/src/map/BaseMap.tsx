import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import {
  Map,
  OfflineManager,
  TransformRequestManager,
  type MapProps,
  type MapRef,
} from '@maplibre/maplibre-react-native'
import Constants from 'expo-constants'
import type { ReactNode, Ref } from 'react'
import { Linking, Pressable, StyleSheet, Text, useColorScheme, View, type ViewProps } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { glyphsUrl } from './glyphs'
import { baseStyle } from './style'
import { nameApp, sizeCache } from './tilePolicy'

// Once, when the first screen with a map loads: before any tile is asked for.
nameApp(TransformRequestManager, Constants.expoConfig?.version ?? '0.0.0')
const retryCacheSize = sizeCache(OfflineManager)

const EDGE = 8

interface Props extends Pick<MapProps, 'onDidFinishLoadingStyle' | 'onPress' | 'onRegionDidChange'> {
  children?: ReactNode
  /** The map's size: MapLibre's own view reports none. */
  onLayout?: ViewProps['onLayout']
  ref?: Ref<MapRef>
  /** For a map whose layers draw text: the name font is written to the phone on first use. */
  withNames?: boolean
}

/** Every full-screen grnyte map: the OSM base, dark in dark appearance, with its credit on the map. Layers go in as children. */
export function BaseMap({ children, onLayout, withNames = false, ...map }: Props) {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light'
  const insets = useSafeAreaInsets()
  const theme = MAP_THEMES[scheme]

  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {/* MapLibre's own credit sits behind an info button, which the tile policy does not allow. */}
      {/* North stays up, as on the web: nothing on the map offers to straighten it. */}
      <Map
        attribution={false}
        logo={false}
        mapStyle={baseStyle(scheme === 'dark', withNames ? glyphsUrl() : undefined)}
        onDidFinishLoadingMap={retryCacheSize}
        style={StyleSheet.absoluteFill}
        touchPitch={false}
        touchRotate={false}
        {...map}
      >
        {children}
      </Map>
      <Pressable
        accessibilityRole="link"
        onPress={() => void Linking.openURL('https://www.openstreetmap.org/copyright').catch(() => undefined)}
        style={{
          bottom: insets.bottom + EDGE,
          // The small credit sits at the bottom of a touch area as tall as Android asks for.
          justifyContent: 'flex-end',
          minHeight: 48,
          position: 'absolute',
          right: insets.right + EDGE,
        }}
        testID="osmCredit"
      >
        {/* b3: 70 % of the halo colour, so the credit reads over any tile. */}
        <Text
          style={{
            backgroundColor: `${theme.halo}b3`,
            borderRadius: 4,
            color: theme.label,
            fontSize: 11,
            paddingHorizontal: 4,
          }}
        >
          © OpenStreetMap
        </Text>
      </Pressable>
    </View>
  )
}
