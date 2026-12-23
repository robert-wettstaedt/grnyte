import { useEffect } from 'react'
import { Alert } from 'react-native'
import { confirmButtons } from './buttons'
import { ChoiceDialog } from './ChoiceDialog'
import type { OpenRequest } from './request'

/** iOS's half: an alert, or a choice that opens at its control. */
export function ConfirmDialog({ open }: { open: OpenRequest }) {
  const { answer, request } = open
  const { message, second, sheet = false, title } = request
  const choice = sheet || second != null
  useEffect(() => {
    if (!choice) Alert.alert(title, message, confirmButtons(request, answer))
  }, [answer, choice, message, request, title])
  return choice ? <ChoiceDialog open={open} /> : null
}
