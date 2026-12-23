import type { ReactNode } from 'react'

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

export type Bar = { action: Action; onCancel?: () => void; title: string }

/** What a page of fields shows below the bar. */
export type Body = {
  busy: boolean
  children: ReactNode
  /** Above the fields instead of in the bar, which would cut a long or large one off. */
  title: string
}
