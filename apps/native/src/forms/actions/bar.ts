import type { ReactElement, ReactNode } from 'react'

export type Action = {
  /** Working: shows it and takes no press. */
  busy?: boolean
  destructive?: boolean
  /** A required field is empty: iOS greys the action out, Android takes the press and the fields say so. */
  incomplete?: boolean
  /** Names what it does (Save, Log, Delete, Next), never Done or OK. */
  label: string
  onPress: () => void
  /** Keeps what was entered: iOS draws it as a checkmark. Any other action stays a word. */
  saves?: boolean
}

export type Bar = {
  /** Left out on a page that only says something, such as that there is nothing to edit. */
  action?: Action
  onCancel?: () => void
  title: string
}

/** What a page of fields shows below the bar. */
export type Body = {
  busy: boolean
  children: ReactNode
  /** React Native content below everything else, such as a line of text with links. */
  footer?: ReactElement
  /** Stays at the bottom of the page, on top of the keyboard: the page's one action. */
  pinned?: ReactElement
  /** A line under the title. */
  subtitle?: string
  /** Above the fields instead of in the bar, which would cut a long or large one off. */
  title: string
}
