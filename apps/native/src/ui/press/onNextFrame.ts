import type { PressableProps } from 'react-native'

/** An `onPress` a frame later, as Android's own views do: a page that opens would hold back the ripple until it is there. */
export const onNextFrame = (onPress: PressableProps['onPress']): PressableProps['onPress'] =>
  onPress && ((event) => void requestAnimationFrame(() => onPress(event)))
