import type { ReactElement, ReactNode } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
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
  /** The name of what "Clear" empties, where the title says more. */
  cleared?: string
  /** Shown in the action's place while waiting; the action is then not drawn. */
  indicator?: ReactElement
  onCancel?: () => void
  /** Empties what the page holds, in one press. `null` while there is nothing to clear, left out where there never is. */
  onClear?: (() => void) | null
  title: string
  /** The bar has no room for the title, so the page shows it above the fields. */
  titleBelow?: boolean
  /** Waiting for the row: the form stands disabled and dimmed, the action is not drawn and `indicator` may be. */
  waiting?: boolean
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
  /** The field that failed, which comes into view. */
  target?: Target
  /** Only where no bar shows it. */
  title?: string
  /** Waiting for the row: fields are disabled, hidden from screen readers and dimmed to 0.55. */
  waiting?: boolean
}

/** Whether Android's bar would cut the title: a part for what keeps its size, and one that grows with the text. `clears`
 *  is a page with "Clear", whose title stays where it is while that comes and goes. */
export const isTitleBelow = ({ fontScale, width }: { fontScale: number; width: number }, clears = false) =>
  width < (clears ? 175 + 185 * fontScale : 145 + 180 * fontScale)

/** The title, where the page has to show it below the bar. */
export function useTitleBelow(title: string, clears?: boolean) {
  const window = useWindowDimensions()
  return Platform.OS === 'android' && isTitleBelow(window, clears) ? title : undefined
}
