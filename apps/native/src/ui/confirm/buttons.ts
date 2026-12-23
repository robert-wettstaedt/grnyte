import en from '@grnyte/shared/messages/en'
import type { RefObject } from 'react'
import type { HostInstance } from 'react-native'

export type ConfirmAnswer = 'action' | 'second' | undefined

export type ConfirmRequest = {
  /** What the button does, as a verb: "Delete", never "OK". */
  action: string
  destructive?: boolean
  message?: string
  second?: {
    /** The control that asked. An iPad points the choice at it. */
    anchor: RefObject<HostInstance | null>
    destructive?: boolean
    label: string
  }
  title: string
}

/** Cancel first: iOS and Android each move it to where it belongs. */
export const confirmButtons = (
  { action, destructive, second }: ConfirmRequest,
  answer: (answer: ConfirmAnswer) => void,
) => [
  { onPress: () => answer(undefined), style: 'cancel' as const, text: en.common_cancel },
  ...(second == null
    ? []
    : [{ onPress: () => answer('second'), style: styleOf(second.destructive), text: second.label }]),
  { onPress: () => answer('action'), style: styleOf(destructive), text: action },
]

const styleOf = (destructive = false) => (destructive ? ('destructive' as const) : ('default' as const))
