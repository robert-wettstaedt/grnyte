import type { ReactElement } from 'react'
import { StyleSheet, View } from 'react-native'
import { useTextScale } from './tile/look/look'

const GAP = 8
/** The longest word, "Directions", with 4 on each side. Four of them fill a screen 320 points wide. */
const NARROWEST = 66
/** Wider, a button looks stretched. */
const WIDEST = 120

/** Up to four tiles of equal width. They stand in pairs, so that large text breaks four into two and two, never three and one. */
export function TileRow({ children }: { children: ReactElement[] }) {
  const scale = useTextScale()
  const pairs = [children.slice(0, 2), children.slice(2)].filter((pair) => pair.length > 0)
  return (
    <View style={styles.row}>
      {pairs.map((pair, index) => (
        <View
          key={index}
          style={[
            styles.pair,
            {
              flexGrow: pair.length,
              maxWidth: across(pair.length, WIDEST * scale),
              // Not `flexBasis`: Yoga keeps the first one, and a new text size would not break the line.
              width: across(pair.length, NARROWEST * scale),
            },
          ]}
        >
          {pair.map((tile) => (
            <View key={tile.key} style={styles.tile}>
              {tile}
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}

const across = (tiles: number, width: number) => tiles * width + (tiles - 1) * GAP

const styles = StyleSheet.create({
  pair: { flexDirection: 'row', gap: GAP },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  tile: { flex: 1 },
})
