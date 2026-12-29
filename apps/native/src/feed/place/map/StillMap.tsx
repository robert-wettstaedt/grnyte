import type { Coords } from '@grnyte/shared/geo/coords'
import { Fragment, useState, type ReactNode } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import type { Padding } from '../../../map/camera/view'
import { CreditText } from '../../../map/layers/credits/CreditText'
import { EMPTY } from '../../../map/style'
import { useScheme } from '../../../map/useMapTheme'
import { frameOf, type Spot } from './frame'
import { GROWS, growthOf } from './growth'
import { Picture } from './Picture'

interface Props {
  /** What stands on the map. Told where each point lies on it, and of none before it knows its own width. */
  children: (spots: readonly Spot[]) => ReactNode
  /** What stays free of points at each edge of a picture so wide. */
  edges?: (width: number) => Padding
  /** Before it grows with large text. */
  height?: number
  points: readonly Coords[]
}

/** A still picture of the map around some points, or the empty ground until there is one. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its frame has tests, its states have stories
export function StillMap({ children, edges, height: base = 120, points }: Props) {
  const scheme = useScheme()
  const { fontScale, scale } = useWindowDimensions()
  const height = base * growthOf(fontScale)
  const [width, setWidth] = useState(0)
  const frame = width > 0 ? frameOf(points, width, height, edges?.(width)) : undefined
  const options = frame && {
    dark: scheme === 'dark',
    height,
    lat: frame.center[1],
    long: frame.center[0],
    width,
    zoom: frame.zoom,
  }
  // A picture has the pixels of the density it was taken at.
  const name = JSON.stringify({ ...options, scale })

  return (
    <View
      onLayout={({ nativeEvent }) => setWidth(Math.round(nativeEvent.layout.width))}
      style={[styles.map, { backgroundColor: EMPTY[scheme], height }]}
    >
      {options && <Picture {...options} key={name} name={name} />}
      {/* Android keeps a text's and a drawing's old layout at a new density, which would cut and misplace them. */}
      <Fragment key={scale}>
        {children(frame?.spots ?? [])}
        <View style={styles.credit}>
          {/* No larger than the map, or its lines would cover the marker. */}
          <CreditText grows={GROWS} />
        </View>
      </Fragment>
    </View>
  )
}

const styles = StyleSheet.create({
  credit: { alignItems: 'flex-end', bottom: 4, left: 4, position: 'absolute', right: 4 },
  map: { alignItems: 'center', justifyContent: 'center' },
})
