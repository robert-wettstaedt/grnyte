import { Button } from '@expo/ui/swift-ui'
import {
  accessibilityAddTraits,
  accessibilityLabel,
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  disabled,
} from '@expo/ui/swift-ui/modifiers'
import { useReducedMotion } from '../../loading/reducedMotion'
import { spokenLabel, type TileLook, type TileProps } from './look'
import { tileShape } from './shape'
import { TileFace } from './TileFace'

/** The SwiftUI button of a tile. Not Expo UI's shared `Button`: on Android that has no padding to set. */
export function TileButton(props: TileLook & TileProps) {
  const still = useReducedMotion()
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
      <TileFace
        {...props}
        iconModifiers={still ? undefined : replaced(!!props.selected)}
        modifiers={tileShape(props)}
      />
    </Button>
  )
}

/** The system's own change between the outlined and the filled icon. */
const replaced = (selected: boolean) => [
  contentTransition('symbolEffect', { symbolEffect: { effect: 'replace' } }),
  animation(Animation.default, selected),
]
