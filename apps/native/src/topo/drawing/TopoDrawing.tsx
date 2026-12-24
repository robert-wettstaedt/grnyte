import { useEffect, type ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Circle, G } from 'react-native-svg'
import { useBefore } from '../../ui/motion/useBefore'
import { markingOf, type Drawing, type Hold, type Size } from './draw'
import { FADE, MarkedLine } from './MarkedLine'
import { CASING, TopoLine } from './TopoLine'

const Dimmed = Animated.createAnimatedComponent(G)

type Props = {
  box: Size
  /** The photo, which fits the box. */
  children: ReactNode
  /** How many times finer than its size it is drawn: an enlarged drawing is a stretched picture otherwise. */
  detail?: number
  /** Nothing while the photo's shape is unknown. */
  drawing: Drawing | undefined
  /** The line that is painted at full strength over the others, which are dimmed. */
  marked?: number
}

/** A topo's photo with its route lines over it. Takes no touch: the viewer finds a tap by where it landed. */
export function TopoDrawing({ box, children, detail = 1, drawing, marked }: Props) {
  // The line that was marked before fades out as the next one draws.
  const { dim, gone, line } = markingOf(drawing, marked, useBefore(marked))
  const strength = useSharedValue(dim)
  useEffect(() => strength.set(withTiming(dim, FADE)), [dim, strength])
  const behind = useAnimatedProps(() => ({ opacity: strength.get() }))
  // Start holds once, on top of the lines.
  const holds = ({ dp, unit }: Drawing, shown: Hold[]) =>
    shown.map(({ color, key, x, y }) => (
      <G key={key}>
        <Circle cx={x} cy={y} fill="#00000059" r={unit} stroke={CASING} strokeWidth={6 * dp} />
        <Circle cx={x} cy={y} fill="none" r={unit} stroke={color} strokeWidth={3 * dp} />
      </G>
    ))
  return (
    <View style={box}>
      {children}
      {drawing != null && (
        <Svg
          height={drawing.drawn.height * detail}
          pointerEvents="none"
          style={{
            left: (box.width - drawing.drawn.width) / 2,
            position: 'absolute',
            top: (box.height - drawing.drawn.height) / 2,
            transform: [{ scale: 1 / detail }],
            transformOrigin: 'top left',
          }}
          viewBox={`0 0 ${drawing.space.width} ${drawing.space.height}`}
          width={drawing.drawn.width * detail}
        >
          {/* Marking changes this one number and the line over it: the lines themselves are not drawn again. */}
          <Dimmed animatedProps={behind}>
            {drawing.lines.map((each) => (
              <TopoLine dp={drawing.dp} key={each.id} line={each} unit={drawing.unit} />
            ))}
            {holds(drawing, drawing.holds)}
          </Dimmed>
          {gone != null && (
            <MarkedLine dp={drawing.dp} key={`gone-${gone.id}`} leaving line={gone} unit={drawing.unit}>
              {holds(
                drawing,
                drawing.holds.filter(({ ids }) => ids.includes(gone.id)),
              )}
            </MarkedLine>
          )}
          {line != null && (
            <MarkedLine dp={drawing.dp} key={line.id} line={line} unit={drawing.unit}>
              {holds(
                drawing,
                drawing.holds.filter(({ ids }) => ids.includes(line.id)),
              )}
            </MarkedLine>
          )}
        </Svg>
      )}
    </View>
  )
}
