import { Box, Button, ToggleButton } from '@expo/ui/jetpack-compose'
import { alpha, height as exactHeight, padding, semantics, size } from '@expo/ui/jetpack-compose/modifiers'
import { spokenLabel, type TileProps } from './look/look'
import { DIMMED, EDGE, PADDING, type TileLook } from './look/useTileLook.android'
import { TileFace } from './TileFace'

const TARGET = [padding(EDGE, EDGE, EDGE, EDGE)]

/**
 * The Compose button of a tile. One that switches is Material's toggle, which moves its corners itself, but whose
 * padding is fixed and too wide for a round tile: `ActionTile` lays the icon over that one.
 */
export function TileButton({ fill, ink, ...props }: TileLook & TileProps) {
  const face = <TileFace {...props} ink={ink} modifiers={props.onPress ? undefined : [alpha(DIMMED)]} />
  const shared = { enabled: !!props.onPress, modifiers: [sized(props), ...named(props)] }
  const colors = { containerColor: fill, contentColor: ink, disabledContainerColor: fill, disabledContentColor: ink }
  return (
    // The host stretches what is directly in it to its own width.
    <Box contentAlignment="center" modifiers={TARGET}>
      {props.selected === undefined ? (
        <Button {...shared} colors={colors} contentPadding={padded(props)} onClick={props.onPress}>
          {face}
        </Button>
      ) : (
        <ToggleButton
          {...shared}
          checked={props.selected}
          colors={{ ...colors, checkedContainerColor: fill, checkedContentColor: ink }}
          onCheckedChange={props.onPress}
        >
          {props.labelled ? face : null}
        </ToggleButton>
      )}
    </Box>
  )
}

const sized = ({ height, width }: Pick<TileLook, 'height' | 'width'>) =>
  width ? size(width, height) : exactHeight(height)

/** TalkBack reads a text inside after the button's own name, so a labelled tile goes without one. */
const named = (props: TileProps) => (props.labelled ? [] : [semantics({ contentDescription: spokenLabel(props) })])

function padded({ labelled }: TileProps) {
  const ends = labelled ? PADDING : 0
  return { bottom: 0, end: ends, start: ends, top: 0 }
}
