import { AccessibilityInfo } from 'react-native'
import { showRefusal } from '../../showRefusal'

/**
 * Android's form only scrolls to a field that takes the focus, so a dialog names any other. Not for a refusal that the
 * person has read before (`known`): only a screen reader is told where it belongs.
 */
export const tellRefusal = (text: string, field: string, known?: boolean) =>
  known ? AccessibilityInfo.announceForAccessibility(`${field}, ${text}`) : showRefusal(text, field)
