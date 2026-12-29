import { Host } from '@expo/ui'
import { Box } from '@expo/ui/jetpack-compose'
import { fillMaxSize } from '@expo/ui/jetpack-compose/modifiers'
import { StyleSheet, View } from 'react-native'
import type { TileProps } from './look/look'
import { DIMMED, useTileLook } from './look/useTileLook.android'
import { TileButton } from './TileButton'
import { TileFace } from './TileFace'

/** One action of the row, as Material's own button. */
export function ActionTile(props: TileProps) {
  const { host, look } = useTileLook(props)
  const { labelled, onPress, selected } = props
  return (
    // A taller tile in the line would stretch it, and the icon would leave the button's middle.
    <View style={styles.tile}>
      <Host
        // `matchContents` is read once, and Favorite loses its label when Directions arrives.
        key={String(!!labelled)}
        matchContents={{ horizontal: labelled, vertical: true }}
        style={host}
      >
        <TileButton {...props} {...look} />
      </Host>
      {selected !== undefined && !labelled && (
        // Only seen: the button below takes the press and says the name.
        <View
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[StyleSheet.absoluteFill, { opacity: onPress ? 1 : DIMMED }]}
        >
          <Host style={StyleSheet.absoluteFill}>
            <Box contentAlignment="center" modifiers={[fillMaxSize()]}>
              <TileFace {...props} ink={look.ink} />
            </Box>
          </Host>
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({ tile: { alignSelf: 'flex-start' } })
