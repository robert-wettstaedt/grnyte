import { AndroidHaptics, impactAsync, ImpactFeedbackStyle, performAndroidHapticsAsync } from 'expo-haptics'
import { Platform } from 'react-native'

/** A light tap as something switches on. A device that cannot play it, or Android below 14, stays still. */
export const switchedOn = () =>
  void (
    Platform.OS === 'android'
      ? performAndroidHapticsAsync(AndroidHaptics.Toggle_On)
      : impactAsync(ImpactFeedbackStyle.Light)
  ).catch(() => undefined)
