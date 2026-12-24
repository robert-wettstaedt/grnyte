import { Linking } from 'react-native'

// Nothing to fall back to: the press then does nothing.
const general = () => void Linking.openSettings().catch(() => {})

/** Opens the app's page in the system settings, which holds its language. */
export const openLanguage = general

/** Opens the system's notification settings for the app. */
export const openNotifications = () => void Linking.openURL('app-settings:notifications').catch(general)
