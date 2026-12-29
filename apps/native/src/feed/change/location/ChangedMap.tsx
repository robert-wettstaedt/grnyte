import type { ChangeMapPoint } from '@grnyte/shared/entities/feed/event/change/change'
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { blockImage, parkingImage } from '../../../map/markers/images/images'
import { useMapTheme } from '../../../map/useMapTheme'
import type { Spot } from '../../place/map/frame'
import { StillMap } from '../../place/map/StillMap'
import { OldPlace } from './OldPlace'

/** Where a place stands now, as its marker, and where it stood, as a dashed outline. The row says it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function ChangedMap({ points }: { points: readonly ChangeMapPoint[] }) {
  const theme = useMapTheme()
  const look = { density: useWindowDimensions().scale }
  const now = points.findIndex(({ variant }) => variant === 'pin')
  const old = points.findIndex(({ variant }) => variant !== 'pin')
  const pin = points.find(({ variant }) => variant === 'pin')
  const marker =
    pin && (pin.kind === 'parking' ? parkingImage(theme, look) : blockImage(pin.estimated ? '?' : '', theme, look))
  return (
    <View {...UNSPOKEN} style={styles.map}>
      <StillMap points={points}>
        {(spots) => {
          const from: Spot | undefined = spots[old]
          const to: Spot | undefined = spots[now]
          return (
            <>
              {from && <OldPlace at={from} kind={points[old].kind} now={to} />}
              {marker && to && (
                // Android fades an image in by itself.
                <Image
                  fadeDuration={0}
                  source={marker.source}
                  style={{
                    height: marker.source.height,
                    left: to.x - marker.source.width / 2,
                    position: 'absolute',
                    top: to.y - marker.source.height / 2,
                    width: marker.source.width,
                  }}
                />
              )}
            </>
          )
        }}
      </StillMap>
    </View>
  )
}

const styles = StyleSheet.create({
  map: { borderRadius: 8, marginTop: 4, overflow: 'hidden', width: '100%' },
})
