import type { ScrollViewInstance } from 'react-native'
import { scrollTo, withSpring, withTiming, type AnimatedRef, type SharedValue } from 'react-native-reanimated'
import { ROW_SPRING } from '../useLayoutMotion'
import { heldAt, shiftOf, type Axis } from './travel'

export type Taken = {
  /** Where the page's scroll starts: on iOS below zero, under the header. */
  top: number
  /** Where the next content comes from, in dp: below for the next one. 0 only fades. */
  travel: number
}

// A spring counts a long frame as a short one, and building the next content takes longer than a timed fade would last.
const FADE = { ...ROW_SPRING, duration: 250 }

/** What scrolls the content. */
type Page = { list: AnimatedRef<ScrollViewInstance>; offset: SharedValue<number> }

/** The old content leaves the way the step goes, and the next follows. Read as it runs: what leaves was drawn before the step. */
export const stepMotion = (taken: SharedValue<Taken | undefined>, page?: Page, axis: Axis = 'y') => ({
  entering: () => {
    'worklet'
    const step = taken.get()
    // Content that arrives without a step, as after loading, is there at once.
    if (step == null) return { animations: {}, initialValues: {} }
    return {
      animations: {
        opacity: withSpring(1, FADE),
        transform: [shiftOf(withSpring(0, ROW_SPRING), axis)],
      },
      initialValues: { opacity: 0, transform: [shiftOf(step.travel, axis)] },
    }
  },
  exiting: () => {
    'worklet'
    const step = taken.get()
    if (step == null) return { animations: { opacity: withTiming(0, { duration: 0 }) }, initialValues: { opacity: 1 } }
    const { top, travel } = step
    // The offset of now, not of the tap: the page may have scrolled on until the next content was there.
    const held = page ? heldAt(page.offset.get(), top) : 0
    // Here, on the same frame as the old content's new place.
    if (page) scrollTo(page.list, 0, top, false)
    return {
      animations: {
        opacity: withSpring(0, FADE),
        // Its place on its own: a step that is still running goes on from where it is, and would swallow it.
        transform: [shiftOf(withSpring(-travel, ROW_SPRING), axis), { translateY: held }],
      },
      initialValues: { opacity: 1, transform: [shiftOf(0, axis), { translateY: held }] },
    }
  },
})
