export type WindowSize = { height: 'compact' | 'regular'; width: 'compact' | 'expanded' | 'medium' }

/** Android's window size classes, in dp or points. A layout reads these, never the device or the orientation. */
export function windowSize({ height, width }: { height: number; width: number }): WindowSize {
  return {
    height: height < 480 ? 'compact' : 'regular',
    width: width < 600 ? 'compact' : width < 840 ? 'medium' : 'expanded',
  }
}
