import { useWindowSize } from '../shell/useWindowSize'

/** Whether the bar floats over the page. An iPad's tab bar goes to the top of a window from about 650 points, and nothing
 *  can stand on it there. UIKit tells nobody, and the bar's own room hides it from the insets. */
export function useFloats() {
  const { height, width } = useWindowSize()
  return width !== 'compact' && height !== 'compact'
}
