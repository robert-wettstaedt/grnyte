import { Host } from '@expo/ui'
import { useTileColors } from './look/colors'
import { tileKind, type TileProps } from './look/look'
import { TileButton } from './TileButton'

/** One action of the row, as a SwiftUI button. Android has its own file. */
export function ActionTile(props: TileProps) {
  const colors = useTileColors()[tileKind(props)]
  return (
    // Without it a tile at the screen's edge shrinks by the notch in landscape.
    <Host ignoreSafeArea="all" matchContents={{ vertical: true }}>
      <TileButton {...props} {...colors} />
    </Host>
  )
}
