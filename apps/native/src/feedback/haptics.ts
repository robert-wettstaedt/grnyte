import { AndroidHaptics, impactAsync, ImpactFeedbackStyle, performAndroidHapticsAsync } from 'expo-haptics'
import { Platform } from 'react-native'

/** A light tap as something switches on. A device that cannot play it, or Android below 14, stays still. */
export const switchedOn = () => tap(AndroidHaptics.Toggle_On)

/** A light tap as a step that destroys something is confirmed. Android below 11 stays still. */
export const confirmed = () => tap(AndroidHaptics.Confirm)

const tap = (android: AndroidHaptics) =>
  void (Platform.OS === 'android' ? performAndroidHapticsAsync(android) : impactAsync(ImpactFeedbackStyle.Light)).catch(
    () => undefined,
  )
