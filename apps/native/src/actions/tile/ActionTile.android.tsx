import { Host } from '@expo/ui'
import { StyleSheet, View } from 'react-native'
import type { TileProps } from './look/look'
import { useTileLook } from './look/useTileLook.android'
import { SwitchingFace } from './switching/SwitchingFace.android'
import { TileButton } from './TileButton'

/** One action of the row, as Material's own button. */
export function ActionTile(props: TileProps) {
  const { host, look } = useTileLook(props)
  const { labelled } = props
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
      {props.selected !== undefined && <SwitchingFace {...props} />}
    </View>
  )
}

const styles = StyleSheet.create({ tile: { alignSelf: 'flex-start' } })
