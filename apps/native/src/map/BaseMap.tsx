import type { MapLayer } from '@grnyte/shared/map/layers/stored'
import {
  Layer,
  Map,
  OfflineManager,
  TransformRequestManager,
  type MapProps,
  type MapRef,
} from '@maplibre/maplibre-react-native'
import Constants from 'expo-constants'
import { Fragment, useState, type ReactNode, type Ref } from 'react'
import { StyleSheet, useWindowDimensions, View, type ViewProps } from 'react-native'
import { glyphsUrl } from './glyphs'
import { CreditCorner } from './layers/credits/CreditCorner'
import { baseStyle, switchedLayers } from './style'
import { nameApp, sizeCache } from './tilePolicy'
import { useScheme } from './useMapTheme'

// Once, when the first screen with a map loads: before any tile is asked for.
nameApp(TransformRequestManager, Constants.expoConfig?.version ?? '0.0.0')
const retryCacheSize = sizeCache(OfflineManager)

interface Props extends Pick<MapProps, 'onPress' | 'onRegionDidChange' | 'onRegionIsChanging' | 'onRegionWillChange'> {
  /** Points at the bottom that something else covers. */
  bottom?: number
  children?: ReactNode
  /** Points at the bottom right that the map's buttons cover. */
  creditRight?: number
  /** Layers and images over the base map. A new style (the appearance, another region layer) drops them, and those sent
   *  while it loads, so they mount afresh once it has loaded. */
  drawn?: ReactNode
  /** Keys of the layers switched off. */
  hidden?: ReadonlySet<string>
  onCredits: () => void
  /** The map's size: MapLibre's own view reports none. */
  onLayout?: ViewProps['onLayout']
  ref?: Ref<MapRef>
  /** Merged, bottom to top. */
  regionLayers?: MapLayer[]
  /** For a map whose layers draw text: the name font is written to the phone on first use. */
  withNames?: boolean
}

/** Every full-screen grnyte map: the OSM base, dark in dark appearance, with its credit on the map. */
export function BaseMap({
  bottom,
  children,
  creditRight,
  drawn,
  hidden,
  onCredits,
  onLayout,
  regionLayers = [],
  withNames = false,
  ...map
}: Props) {
  const scheme = useScheme()
  const { scale } = useWindowDimensions()
  const parts = { glyphs: withNames ? glyphsUrl() : undefined, regionLayers }
  // With the display density: a new one makes a new map, which loads its style from the start.
  const styleText = `${scale} ${JSON.stringify(baseStyle(scheme === 'dark', parts))}`
  // The style on the map. `hidden` as it was when built: a switch must not change the style. `build` goes into the
  // style, because iOS skips a change that is taken back at once and would never report it loaded.
  const [style, setStyle] = useState({ build: 0, hidden, loaded: false, loads: 0, text: styleText })
  if (style.text !== styleText) setStyle({ ...style, build: style.build + 1, hidden, loaded: false, text: styleText })

  return (
    <View onLayout={onLayout} style={StyleSheet.absoluteFill}>
      {/* MapLibre's own credit sits behind an info button, which the tile policy does not allow. */}
      {/* North stays up, as on the web: nothing on the map offers to straighten it. */}
      {/* The map reads the display density once, when it is made: a new density needs a new map. */}
      <Map
        attribution={false}
        // Android: MapLibre names itself to TalkBack, beside the element that zooms.
        importantForAccessibility="no-hide-descendants"
        key={scale}
        logo={false}
        mapStyle={{
          ...baseStyle(scheme === 'dark', { ...parts, hidden: style.hidden }),
          metadata: { build: style.build },
        }}
        onDidFinishLoadingMap={retryCacheSize}
        onDidFinishLoadingStyle={() => setStyle((now) => ({ ...now, loaded: true, loads: now.loads + 1 }))}
        style={StyleSheet.absoluteFill}
        touchPitch={false}
        touchRotate={false}
        {...map}
      >
        {children}
        {style.loaded && (
          <Fragment key={style.loads}>
            {/* The style's own layers, taken over by id: switching one in the style would load the whole style again.
                Mounted per style, because on Android one that stays keeps switching the layer of the style before. */}
            {switchedLayers(scheme === 'dark', regionLayers).map(({ key, layer }) => (
              <Layer {...layer} key={layer.id} layout={{ visibility: hidden?.has(key) ? 'none' : 'visible' }} />
            ))}
            {drawn}
          </Fragment>
        )}
      </Map>
      {/* Android keeps a text's old layout at a new density, which would cut the credit off. */}
      <CreditCorner bottom={bottom} key={`credit ${scale}`} onPress={onCredits} right={creditRight} />
    </View>
  )
}
