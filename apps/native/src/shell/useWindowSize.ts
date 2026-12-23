import { useWindowDimensions } from 'react-native'
import { windowSize, type WindowSize } from './windowSize'

/** The size classes of the app's window as it is now: they follow a rotation, a fold and a split screen. */
export const useWindowSize = (): WindowSize => windowSize(useWindowDimensions())
