import { AccessibilityInfo } from 'react-native'
import { createToaster, undoToast } from './toast'

/** The app's one toaster. Android's "Time to take action" setting can keep a toast longer. */
export const toaster = createToaster({ timeout: (ms) => AccessibilityInfo.getRecommendedTimeoutMillis(ms) })

export const notifyUndo = (options: Parameters<typeof undoToast>[0]) => toaster.create(undoToast(options))
