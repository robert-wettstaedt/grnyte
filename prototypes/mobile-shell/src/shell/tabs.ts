export const TABS = [
  { name: 'explore', href: '/explore', label: 'Explore', md: 'explore', sf: 'map' },
  { name: 'feed', href: '/feed', label: 'Feed', md: 'dynamic_feed', sf: 'newspaper' },
  { name: 'profile', href: '/profile', label: 'Profile', md: 'person', sf: 'person.crop.circle' },
] as const;

export type TabDef = (typeof TABS)[number];

/** Material window size classes (developer.android.com, use-window-size-classes). */
export function useRail(width: number, height: number) {
  return width >= 840 && height >= 480;
}
