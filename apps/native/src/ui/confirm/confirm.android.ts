import { Alert } from 'react-native'
import { confirmButtons, type ConfirmAnswer, type ConfirmRequest } from './buttons'

/** Android's half of `confirm.ts`: Back and a tap outside answer nothing, as Cancel does. */
// shortcut: the system's older dialog has no destructive colour; Compose's AlertDialog does, once `@expo/ui` 58.2 installs (#1447).
export const confirm = (request: ConfirmRequest) =>
  new Promise<ConfirmAnswer>((resolve) =>
    Alert.alert(request.title, request.message, confirmButtons(request, resolve), {
      cancelable: true,
      onDismiss: () => resolve(undefined),
    }),
  )
