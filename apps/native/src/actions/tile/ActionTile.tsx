import { Host } from '@expo/ui'
import { useTileLook, type TileProps } from './look'
import { TileButton } from './TileButton'

/** One action of the row, as a SwiftUI button. Android has its own file. */
export function ActionTile(props: TileProps) {
  const { host, look } = useTileLook(props)
  return (
    // Without it a tile at the screen's edge shrinks by the notch in landscape.
    <Host
      ignoreSafeArea="all"
      // `matchContents` is read once, and Favorite loses its label when Directions arrives.
      key={String(!!props.labelled)}
      matchContents={{ horizontal: props.labelled, vertical: true }}
      style={host}
    >
      <TileButton {...props} {...look} />
    </Host>
  )
}
