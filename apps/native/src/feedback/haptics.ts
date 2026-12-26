import {
  AndroidHaptics,
  impactAsync,
  ImpactFeedbackStyle,
  notificationAsync,
  NotificationFeedbackType,
  performAndroidHapticsAsync,
} from 'expo-haptics'
import { Platform } from 'react-native'

/** A light tap as something switches on. A device that cannot play it, or Android below 14, stays still. */
export const switchedOn = () => tap(AndroidHaptics.Toggle_On)

/** A light tap as a step that destroys something is confirmed. Android below 11 stays still. */
export const confirmed = () => tap(AndroidHaptics.Confirm)

/** A light tap as something is copied. Android below 11 stays still. */
export const copied = () => tap(AndroidHaptics.Confirm)

/** A light tap as somebody knocks on the welcome page's logo. */
export const knocked = () => tap(AndroidHaptics.Context_Click)

const tap = (android: AndroidHaptics) =>
  void (Platform.OS === 'android' ? performAndroidHapticsAsync(android) : impactAsync(ImpactFeedbackStyle.Light)).catch(
    () => undefined,
  )

/** The system's failure pattern as a save is refused. Android below 11 stays still. */
export const saveFailed = () =>
  void (
    Platform.OS === 'android'
      ? performAndroidHapticsAsync(AndroidHaptics.Reject)
      : notificationAsync(NotificationFeedbackType.Error)
  ).catch(() => undefined)
