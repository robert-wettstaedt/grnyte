import { ICONS, type IconName } from '@grnyte/shared/theme/icons'
import type { SFSymbol } from 'expo-symbols'

/** The symbol `os` draws for a name, or nothing where the list gives none: then Lucide draws it. */
export function symbolOf(name: IconName, filled: boolean, os: string): undefined | { md: string } | { sf: SFSymbol } {
  const entry = ICONS[name]
  if (os === 'ios') {
    // Does not compile when a filled name's symbol has no `.fill` variant.
    if (filled && 'filled' in entry) return { sf: `${entry.sf}.fill` }
    if ('sf' in entry) return { sf: entry.sf }
  }
  if (os === 'android' && 'md' in entry) return { md: entry.md }
}

/** Whether a drawable's address names one that the build compiled in. Metro and an over-the-air update give plain XML, which `Image` leaves empty. */
export const compiled = (uri: string) => /^\w+$/.test(uri)
