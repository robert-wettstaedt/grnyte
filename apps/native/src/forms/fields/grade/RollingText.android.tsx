import { AnimatedVisibility, EnterTransition, ExitTransition, Text } from '@expo/ui/jetpack-compose'
import { useState, type ComponentProps } from 'react'

/** A text that rolls to its next one, as `numericText` does on iPhone: two take turns, one leaves while the other comes. */
export function RollingText({
  color,
  down,
  style,
  text,
}: Pick<ComponentProps<typeof Text>, 'color' | 'style'> & { down: boolean; text: string }) {
  // The leaving text keeps its color.
  const [{ front, gone, now }, setTurn] = useState({ front: 0, gone: { color, text: '' }, now: { color, text } })
  if (now.text !== text) setTurn({ front: 1 - front, gone: now, now: { color, text } })
  else if (now.color !== color) setTurn({ front, gone, now: { color, text } })
  const from = down ? -0.6 : 0.6
  return [0, 1].map((turn) => (
    <AnimatedVisibility
      enterTransition={EnterTransition.fadeIn().plus(EnterTransition.slideInVertically({ initialOffsetY: from }))}
      exitTransition={ExitTransition.fadeOut().plus(ExitTransition.slideOutVertically({ targetOffsetY: -from }))}
      key={turn}
      visible={turn === front}
    >
      <Text color={(turn === front ? now : gone).color} style={style}>
        {(turn === front ? now : gone).text}
      </Text>
    </AnimatedVisibility>
  ))
}
