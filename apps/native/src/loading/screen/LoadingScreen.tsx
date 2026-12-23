import { createContext, useState, type ReactNode } from 'react'
import { AccessibilityInfo } from 'react-native'
import { m } from '../../paraglide/messages'
import { announceOnce } from './announceOnce'

/** Called by a placeholder when it becomes visible. */
export const ShownContext = createContext<() => void>(() => undefined)

/** Wraps one screen: a screen reader hears "Loading…" once, when the first placeholder under it shows. */
export function LoadingScreen({ children }: { children: ReactNode }) {
  const [shown] = useState(() => announceOnce(() => AccessibilityInfo.announceForAccessibility(m.common_syncing())))
  return <ShownContext value={shown}>{children}</ShownContext>
}
