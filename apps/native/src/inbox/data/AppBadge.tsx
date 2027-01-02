import { UNREAD_CAP } from '@grnyte/shared/entities/feed/notification/unread'
import { setBadgeCountAsync } from 'expo-notifications'
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useUnread } from './useUnread'

/**
 * Keeps the number on the iPhone's app icon at the device's unread count. Never mounted on Android: there the call at
 * zero removes every shown notification, and the launcher's dot follows those by itself.
 */
export function AppBadge() {
  const count = useUnread()
  useEffect(() => {
    if (count == null) return
    // Without the badge permission it does nothing.
    const set = () => void setBadgeCountAsync(Math.min(count, UNREAD_CAP)).catch(() => undefined)
    set()
    // A push in the background sets the server's count, which the device may be ahead of.
    const listener = AppState.addEventListener('change', (state) => {
      if (state === 'active') set()
    })
    return () => listener.remove()
  }, [count])
  return null
}
