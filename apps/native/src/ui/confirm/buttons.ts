import type { RefObject } from 'react'
import type { HostInstance } from 'react-native'
import { m } from '../../paraglide/messages'

export type ConfirmAnswer = 'action' | 'second' | undefined

export type ConfirmRequest = {
  /** What the button does, as a verb: "Delete", never "OK". */
  action: string
  /** Without a Cancel: it says something and asks nothing. */
  alone?: boolean
  destructive?: boolean
  message?: string
  second?: {
    /** The control that asked. iOS opens the choice at it. */
    anchor: RefObject<HostInstance | null>
    destructive?: boolean
    label: string
  }
  /** iOS asks at the bottom edge, as for unsaved changes when a form is left. */
  sheet?: boolean
  title: string
}

/** Cancel first: iOS and Android each move it to where it belongs. */
export const confirmButtons = (
  { action, alone = false, destructive, second }: ConfirmRequest,
  answer: (answer: ConfirmAnswer) => void,
) => [
  ...(alone ? [] : [{ onPress: () => answer(undefined), style: 'cancel' as const, text: m.common_cancel() }]),
  ...(second == null
    ? []
    : [{ onPress: () => answer('second'), style: styleOf(second.destructive), text: second.label }]),
  { onPress: () => answer('action'), style: styleOf(destructive), text: action },
]

const styleOf = (destructive = false) => (destructive ? ('destructive' as const) : ('default' as const))
