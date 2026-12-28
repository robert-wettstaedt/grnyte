import type { Coords } from '@grnyte/shared/geo/coords'
import { useState, type ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { CreditText } from '../../../map/layers/credits/CreditText'
import { EMPTY } from '../../../map/style'
import { useScheme } from '../../../map/useMapTheme'
import { frameOf, type Spot } from './frame'
import { Picture } from './Picture'

const HEIGHT = 120
/** How far it grows with large text. The credit no further, or its lines would cover the marker. */
const GROWS = 2

interface Props {
  /** What stands on the map. Told where each point lies on it, and of none before it knows its own width. */
  children: (spots: readonly Spot[]) => ReactNode
  points: readonly Coords[]
}

/** A still picture of the map around some points, or the empty ground until there is one. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its frame has tests, its states have stories
export function StillMap({ children, points }: Props) {
  const scheme = useScheme()
  const { fontScale, scale } = useWindowDimensions()
  const height = HEIGHT * Math.min(Math.max(fontScale, 1), GROWS)
  const [width, setWidth] = useState(0)
  const frame = width > 0 ? frameOf(points, width, height) : undefined
  const options = frame && {
    dark: scheme === 'dark',
    height,
    lat: frame.center[1],
    long: frame.center[0],
    width,
    zoom: frame.zoom,
  }
  const name = JSON.stringify(options)

  return (
    <View
      onLayout={({ nativeEvent }) => setWidth(Math.round(nativeEvent.layout.width))}
      style={[styles.map, { backgroundColor: EMPTY[scheme], height }]}
    >
      {options && <Picture {...options} key={name} name={name} />}
      {children(frame?.spots ?? [])}
      <View style={styles.credit}>
        {/* Android keeps a text's old layout at a new density, which would cut the credit off. */}
        <CreditText grows={GROWS} key={scale} />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  credit: { alignItems: 'flex-end', bottom: 4, left: 4, position: 'absolute', right: 4 },
  map: { alignItems: 'center', justifyContent: 'center' },
})
