import { useReducedMotion } from '../../../../loading/reducedMotion'
import { SLIDE, SPRING_CURVE } from '../../../../ui/motion/useLayoutMotion'

/** The spring for a row's place in the list. Not Reanimated's `layout`: that one also slides the rows when the head grows.
 *  It is there with no duration while nothing moves: one that comes only with the new place does not slide to it. */
export function useSlide(property: 'height' | 'top', on: boolean) {
  const still = useReducedMotion()
  return {
    transitionDuration: on && !still ? SLIDE : 0,
    transitionProperty: property,
    transitionTimingFunction: SPRING_CURVE,
  }
}
