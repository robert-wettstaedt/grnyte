import { AccessibilityInfo } from 'react-native'
import { m } from '../../paraglide/messages'

/** After a press on "Clear": the button is gone with its focus, and iOS would cut the words off for what comes next. */
export const sayCleared = (label: string) =>
  AccessibilityInfo.announceForAccessibilityWithOptions(`${label}, ${m.form_none()}`, { queue: true })
