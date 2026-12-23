import { Platform, type TextStyle } from 'react-native'
import { useMarkdownColors, type MarkdownColors } from '../colors'

/** What a block hands down to the text inside it. */
export type Look = { colors: MarkdownColors; text: TextStyle }

const SIZE = 16
export const MONO = { fontFamily: Platform.select({ default: 'monospace', ios: 'Menlo' }), fontSize: SIZE * 0.85 }

export function useMarkdownLook(): Look {
  const colors = useMarkdownColors()
  return { colors, text: { color: colors.text, fontSize: SIZE, lineHeight: SIZE * 1.5 } }
}
