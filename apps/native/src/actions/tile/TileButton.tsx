import { Button } from '@expo/ui/swift-ui'
import { accessibilityAddTraits, accessibilityLabel, buttonStyle, disabled } from '@expo/ui/swift-ui/modifiers'
import { spokenLabel, type TileColors, type TileProps } from './look/look'
import { tileShape } from './look/shape'
import { TileFace } from './TileFace'

/** The SwiftUI button of a tile. Not Expo UI's shared `Button`: on Android that has no padding to set. */
export function TileButton(props: TileColors & TileProps) {
  return (
    <Button
      modifiers={[
        buttonStyle('plain'),
        disabled(!props.onPress),
        accessibilityLabel(spokenLabel(props)),
        accessibilityAddTraits(props.selected ? ['isSelected'] : []),
      ]}
      onPress={props.onPress}
    >
      <TileFace {...props} modifiers={tileShape(props.fill)} />
    </Button>
  )
}
