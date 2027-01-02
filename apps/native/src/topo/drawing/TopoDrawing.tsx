import { useEffect, type ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedProps, useSharedValue, withTiming } from 'react-native-reanimated'
import Svg, { Circle, G } from 'react-native-svg'
import type { Size } from '../../media/viewer/page/zoom'
import { useBefore } from '../../ui/motion/useBefore'
import { markingOf, type Drawing, type Hold } from './draw'
import { FADE, MarkedLine } from './MarkedLine'
import { CASING, TopoLine } from './TopoLine'

const Dimmed = Animated.createAnimatedComponent(G)

type Props = {
  /**
   * The marked line and `over` get a sheet of their own: Android paints a whole sheet again for one change in it,
   * which took 53 ms a move with every line on it (Pixel 5). It costs the memory of a second picture.
   */
  apart?: boolean
  box: Size
  /** The photo, which fits the box. */
  children: ReactNode
  /** How many times finer than its size it is drawn: an enlarged drawing is a stretched picture otherwise. */
  detail?: number
  /** Nothing while the photo's shape is unknown. */
  drawing: Drawing | undefined
  /** The line that is painted at full strength over the others, which are dimmed. */
  marked?: number
  /** Drawn above the lines, in the drawing's units. */
  over?: ReactNode
}

/** A topo's photo with its route lines over it. Takes no touch: the viewer finds a tap by where it landed. */
export function TopoDrawing({ apart = false, box, children, detail = 1, drawing, marked, over }: Props) {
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
  const sheet = ({ drawn, space }: Drawing) =>
    ({
      height: drawn.height * detail,
      pointerEvents: 'none',
      style: {
        left: (box.width - drawn.width) / 2,
        position: 'absolute',
        top: (box.height - drawn.height) / 2,
        transform: [{ scale: 1 / detail }],
        transformOrigin: 'top left',
      },
      viewBox: `0 0 ${space.width} ${space.height}`,
      width: drawn.width * detail,
    }) as const
  const above = (drawing: Drawing) => (
    <>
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
      {over}
    </>
  )
  return (
    <View style={box}>
      {children}
      {drawing != null && (
        <>
          <Svg {...sheet(drawing)}>
            {/* Marking changes this one number and the line over it: the other lines are not drawn again. */}
            <Dimmed animatedProps={behind}>
              {drawing.lines.map(
                (each) =>
                  !(apart && each.id === marked) && (
                    <TopoLine dp={drawing.dp} key={each.id} line={each} unit={drawing.unit} />
                  ),
              )}
              {holds(
                drawing,
                drawing.holds.filter(({ ids }) => !(apart && marked != null && ids.includes(marked))),
              )}
            </Dimmed>
            {apart ? null : above(drawing)}
          </Svg>
          {apart && <Svg {...sheet(drawing)}>{above(drawing)}</Svg>}
        </>
      )}
    </View>
  )
}
