import { ActionSheetIOS, Alert, findNodeHandle } from 'react-native'
import { confirmButtons, type ConfirmAnswer, type ConfirmRequest } from './buttons'

/**
 * Asks before a step that matters and answers what was chosen, `undefined` for Cancel. The dialog closes at once,
 * so the caller reports what the step did. This is iOS; Android has its own file.
 */
// shortcut: an iPhone centres the choice; SwiftUI's ConfirmationDialog anchors it there too, once `@expo/ui` 58.2 installs (#1447).
export const confirm = (request: ConfirmRequest) =>
  new Promise<ConfirmAnswer>((resolve) => {
    const { message, second, title } = request
    if (second == null) return Alert.alert(title, message, confirmButtons(request, resolve))

    // Stacked, the main action is on top and Cancel at the bottom.
    const buttons = confirmButtons(request, resolve).reverse()

    ActionSheetIOS.showActionSheetWithOptions(
      {
        anchor: findNodeHandle(second.anchor.current),
        cancelButtonIndex: buttons.length - 1,
        destructiveButtonIndex: buttons.flatMap(({ style }, index) => (style === 'destructive' ? [index] : [])),
        message,
        options: buttons.map(({ text }) => text),
        title,
      },
      (index) => buttons[index]?.onPress(),
    )
  })
