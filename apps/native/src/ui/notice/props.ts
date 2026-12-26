import type { SymbolIconName } from '@grnyte/shared/theme/icons'

export interface ContentNoticeProps {
  /** The way on, where there is one. */
  action?: { label: string; onPress: () => void }
  /** Has the screen reader read the words when they appear or change, or this text where the title is in the header. */
  announce?: boolean | string
  /** One sentence. */
  description: string
  icon: SymbolIconName
  testID?: string
  /** Left out where the page's header already says it. */
  title?: string
}
