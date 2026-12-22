/** `icon` is a name of the shared icon list, `label` a key of the message catalogue. */
export const TABS = [
  { href: '/explore', icon: 'explore', label: 'tab_explore', name: 'explore' },
  { href: '/feed', icon: 'feed', label: 'tab_feed', name: 'feed' },
  { href: '/profile', icon: 'profile', label: 'tab_profile', name: 'profile' },
] as const

/** Material's expanded width and its compact height: a rail needs both. */
export function barShape({
  height,
  pathname,
  width,
}: {
  height: number
  pathname: string
  width: number
}): 'hidden' | 'pill' | 'rail' {
  if (width >= 840 && height >= 480) return 'rail'
  // A place is a sheet only on a narrow, tall window, where it covers the pill. Elsewhere it is a side panel.
  const sheet = width < 600 && height >= 480 && /^\/explore\/place(\/|$)/.test(pathname)
  return sheet ? 'hidden' : 'pill'
}

export function initials(name: string): string {
  const [first = '', second = ''] = name.trim().split(/\s+/)
  return (first.slice(0, 1) + second.slice(0, 1)).toUpperCase()
}
