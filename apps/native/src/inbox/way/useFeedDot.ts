import { useSegments } from 'expo-router'
import { useState } from 'react'
import { useUnread } from '../data/useUnread'

/** How much unread waits behind the feed's tab while another tab is open, also under a page that covers both. */
export function useFeedDot() {
  const [group, name]: readonly string[] = useSegments()
  const [open, setOpen] = useState(name)
  if (group === '(tabs)' && name !== open) setOpen(name)
  const unread = useUnread()
  return open === 'feed' ? undefined : unread
}
