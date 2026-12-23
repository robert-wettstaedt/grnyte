import { Platform, type TextStyle } from 'react-native'
import type { Roles } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'

/** What a block hands down to the text inside it. */
export type Look = { colors: Roles; text: TextStyle }

const SIZE = 16
export const MONO = { fontFamily: Platform.select({ default: 'monospace', ios: 'Menlo' }), fontSize: SIZE * 0.85 }

export function useMarkdownLook(): Look {
  const colors = useTheme()
  return { colors, text: { color: colors.text, fontSize: SIZE, lineHeight: SIZE * 1.5 } }
}
