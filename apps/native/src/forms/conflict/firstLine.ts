import { useWindowDimensions } from 'react-native'

/** The avatar's size. It does not grow with the text. */
export const SIZE = 20

/** The small text's line on both systems. */
const LINE = 16

/** How far to move the avatar and the text down, so that the avatar stands in the middle of a text's first line. */
export function useFirstLine() {
  const over = (LINE * useWindowDimensions().fontScale - SIZE) / 2
  return { avatar: Math.max(0, over), text: Math.max(0, -over) }
}
