import Constants from 'expo-constants'
import { ActivityAction, startActivityAsync } from 'expo-intent-launcher'
import { Linking } from 'react-native'

const APP = Constants.expoConfig?.android?.package

// A phone maker may have taken a page out: the app's own page then. A second press while the first page opens is no
// such case.
const open = (action: ActivityAction, params: Parameters<typeof startActivityAsync>[1]) =>
  void startActivityAsync(action, params).catch((error: { code?: string }) => {
    if (error.code !== 'E_ACTIVITY_ALREADY_STARTED') void Linking.openSettings().catch(() => {})
  })

/** As `system.ts`: the system's language page for the app, which React Native's own intents cannot name. */
export const openLanguage = () => open(ActivityAction.APP_LOCALE_SETTINGS, { data: `package:${APP}` })

export const openNotifications = () =>
  open(ActivityAction.APP_NOTIFICATION_SETTINGS, { extra: { 'android.provider.extra.APP_PACKAGE': APP } })
