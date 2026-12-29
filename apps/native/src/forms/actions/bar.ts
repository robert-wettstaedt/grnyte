import type { ReactElement, ReactNode } from 'react'
import type { Target } from '../fields/check/scrollToRow'

export type Action = {
  /** Working: shows it and takes no press. */
  busy?: boolean
  destructive?: boolean
  /** A required field is empty: iOS greys the action out, Android takes the press and the fields say so. */
  incomplete?: boolean
  /** Names what it does (Save, Log, Delete, Next). Done only hands a step's input to its form, never OK. */
  label: string
  onPress: () => void
  /** Keeps what was entered: the bar draws it as a checkmark. Any other action stays a word. */
  saves?: boolean
}

export type Bar = {
  /** Left out on a page that only says something, such as that there is nothing to edit. */
  action?: Action
  onCancel?: () => void
  title: string
  /** The bar has no room for the title, so the page shows it above the fields. */
  titleBelow?: boolean
}

/** What a page of fields shows below the bar. */
export type Body = {
  /** What the fields are about, such as a route: React Native content in a card above them. */
  about?: ReactElement
  busy: boolean
  children: ReactNode
  /** React Native content below everything else, such as a line of text with links. */
  footer?: ReactElement
  /** A change of it takes the rows along that come and go with it. Only iOS needs to be told. */
  moves?: number
  /** Stays at the bottom of the page, on top of the keyboard: the page's one action. */
  pinned?: ReactElement
  /** A line above the fields, under the title where there is one. */
  subtitle?: string
  /** The field that failed, which comes into view. Only iOS needs to be told: Android follows the focus. */
  target?: Target
  /** Only where no bar shows it. */
  title?: string
}
