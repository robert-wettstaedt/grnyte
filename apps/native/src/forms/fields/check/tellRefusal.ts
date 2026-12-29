import { AccessibilityInfo } from 'react-native'

/** For a refused field that takes no focus: the form has scrolled to it, so only a screen reader still has to be told. */
export const tellRefusal = (text: string, field: string, _known?: boolean) =>
  AccessibilityInfo.announceForAccessibility(`${field}, ${text}`)
