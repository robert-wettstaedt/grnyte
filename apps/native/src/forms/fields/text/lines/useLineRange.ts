import { useWindowDimensions } from 'react-native'
import { useWindowSize } from '../../../../shell/useWindowSize'
import { lineRange } from './lineRange'

/** `low`: how many lines fit above the keyboard on a phone on its side. `room`: see `lineRange`. */
export function useLineRange(low: number, room?: number) {
  const { fontScale } = useWindowDimensions()
  return lineRange(fontScale, useWindowSize().height === 'compact' ? low : 12, room)
}
