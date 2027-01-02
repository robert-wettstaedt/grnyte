import { createContext, use, type ComponentRef, type ReactNode, type Ref } from 'react'
import type { LayoutChangeEvent, View, ViewStyle } from 'react-native'
import Animated from 'react-native-reanimated'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { useSlide } from './motion/useSlide'

interface Cells {
  /** Only while the rows change, see `arrivals`. */
  arrived?: ReadonlySet<string>
  /** Of the rows, in their order. */
  keys: readonly string[]
  /** A row changes its height: those below slide to their places. */
  slides?: boolean
}

interface Props {
  children: ReactNode
  index: number
  onLayout: (event: LayoutChangeEvent) => void
  /** FlashList measures the row by it. */
  ref?: Ref<ComponentRef<typeof View>>
  /** Where the row stands. Its opacity is for sticky headers and would fight the fades. */
  style: ViewStyle
}

/** What FlashList does not hand its cells. */
export const CellsContext = createContext<Cells>({ keys: [] })

/** The view around a row. Keyed by the row: FlashList gives the cell of a row out of reach to another one, which would
 *  slide over from there and fade from one photo to the other. */
export function PlaceCell({ children, index, onLayout, ref, style: { opacity: _, ...place } }: Props) {
  const { arrived, keys, slides = false } = use(CellsContext)
  const { fadeInLate, fadeOutFast } = useLayoutMotion()
  const slide = useSlide('top', slides || arrived != null)
  const key = keys[index]
  return (
    <Animated.View
      entering={key != null && arrived?.has(key) ? fadeInLate : undefined}
      exiting={fadeOutFast}
      key={key}
      onLayout={onLayout}
      ref={ref}
      style={[place, slide]}
    >
      {children}
    </Animated.View>
  )
}
