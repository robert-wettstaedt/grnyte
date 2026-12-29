import { cubicBezier } from 'react-native-reanimated'
import { useReducedMotion } from '../../../../loading/reducedMotion'

/** As `spring` of `useLayoutMotion`, within 1%. */
const SPRING = cubicBezier(0.25, 0.19, 0.17, 0.91)

/** In milliseconds. */
export const SLIDE = 400

/** The spring for a row's place in the list. Not Reanimated's `layout`: that one also slides the rows when the head grows.
 *  It is there with no duration while nothing moves: one that comes only with the new place does not slide to it. */
export function useSlide(property: 'height' | 'top', on: boolean) {
  const still = useReducedMotion()
  return {
    transitionDuration: on && !still ? SLIDE : 0,
    transitionProperty: property,
    transitionTimingFunction: SPRING,
  }
}
