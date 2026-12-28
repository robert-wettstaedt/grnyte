import { FadeIn, FadeOut, LinearTransition, ReduceMotion } from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'

/** How long `fadeIn` and `fadeOut` take. */
export const FADE = 150
// Reanimated reads the reduced motion setting once at launch. The hook below follows it.
const { Never } = ReduceMotion
const MOVING = {
  fadeAway: FadeOut.duration(600).reduceMotion(Never),
  fadeIn: FadeIn.duration(FADE).reduceMotion(Never),
  fadeInLate: FadeIn.delay(120).duration(FADE).reduceMotion(Never),
  fadeOut: FadeOut.duration(FADE).reduceMotion(Never),
  fadeOutFast: FadeOut.duration(80).reduceMotion(Never),
  hold: FadeOut.delay(600).duration(1).reduceMotion(Never),
  spring: LinearTransition.springify(400).dampingRatio(1).reduceMotion(Never),
}
/** The same spring for a value a row animates itself. Reduced motion is up to the caller, as with `Never` above. */
export const ROW_SPRING = { dampingRatio: 1, duration: 400, reduceMotion: Never }
/** For a text or an icon that takes the place of another: it fades where it is, with reduced motion too. */
export const SWAP = {
  entering: FadeIn.duration(200).reduceMotion(Never),
  exiting: FadeOut.duration(150).reduceMotion(Never),
}
const STILL: Partial<typeof MOVING> = {}

/**
 * For views that come, go or change place: `spring` for the place and size (0.4 s, no bounce), `fadeIn` and `fadeOut`,
 * `fadeInLate` and `fadeOutFast` where a neighbour slides over the same place,
 * `fadeAway` for a mark that leaves slowly, and `hold` for what a shrinking frame covers: it stays until that is closed.
 * With reduced motion all of them are missing, and everything is at once.
 */
export const useLayoutMotion = (): Partial<typeof MOVING> => (useReducedMotion() ? STILL : MOVING)
