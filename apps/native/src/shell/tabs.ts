/** `md` is a Material Symbol, `sf` an SF Symbol; `label` is a key of the message catalogue. */
export const TABS = [
  { href: '/explore', label: 'tab_explore', md: 'explore', name: 'explore', sf: 'map' },
  { href: '/feed', label: 'tab_feed', md: 'dynamic_feed', name: 'feed', sf: 'newspaper' },
  { href: '/profile', label: 'tab_profile', md: 'person', name: 'profile', sf: 'person.crop.circle' },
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
