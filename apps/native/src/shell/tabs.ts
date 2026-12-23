import type { WindowSize } from './windowSize'

/** `icon` is a name of the shared icon list, `label` a key of the message catalogue. */
export const TABS = [
  { href: '/explore', icon: 'explore', label: 'tab_explore', name: 'explore' },
  { href: '/feed', icon: 'feed', label: 'tab_feed', name: 'feed' },
  { href: '/profile', icon: 'profile', label: 'tab_profile', name: 'profile' },
] as const

export const PILL_HEIGHT = 64
export const PILL_GAP = 12

/** Material's expanded width and its compact height: a rail needs both. */
export function barShape({ height, pathname, width }: WindowSize & { pathname: string }): 'hidden' | 'pill' | 'rail' {
  if (width === 'expanded' && height === 'regular') return 'rail'
  // A place is a sheet only on a narrow, tall window, where it covers the pill. Elsewhere it is a side panel.
  const sheet = width === 'compact' && height === 'regular' && /^\/explore\/place(\/|$)/.test(pathname)
  return sheet ? 'hidden' : 'pill'
}

/** The room the bar and the system take at the bottom: the rail is at the side. */
export const barRoom = (shape: ReturnType<typeof barShape>, bottom: number) =>
  bottom + (shape === 'pill' ? PILL_GAP + PILL_HEIGHT + PILL_GAP : 0)

export function initials(name: string): string {
  const [first = '', second = ''] = name.trim().split(/\s+/)
  return (first.slice(0, 1) + second.slice(0, 1)).toUpperCase()
}
