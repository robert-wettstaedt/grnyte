import { use } from 'react'
import { Platform, type TextStyle } from 'react-native'
import type { Roles } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import { LinkOpeners, type Openers } from '../LinkOpeners'

/** What a block hands down to the text inside it. */
export type Look = { colors: Roles; open: Openers; text: TextStyle }

const SIZE = 16
export const MONO = { fontFamily: Platform.select({ default: 'monospace', ios: 'Menlo' }), fontSize: SIZE * 0.85 }

export function useMarkdownLook(): Look {
  const colors = useTheme()
  return { colors, open: use(LinkOpeners), text: { color: colors.text, fontSize: SIZE, lineHeight: SIZE * 1.5 } }
}
