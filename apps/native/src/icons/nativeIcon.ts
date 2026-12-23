import { ICONS, type SymbolIconName } from '@grnyte/shared/theme/icons'
import type { SFSymbol } from 'expo-symbols'

/** For a native control (toolbar button, menu): the SF Symbol's name here, a vector drawable on Android. */
export function nativeIcon(name: SymbolIconName, filled = false): number | SFSymbol {
  const entry = ICONS[name]
  return filled && 'filled' in entry ? `${entry.sf}.fill` : entry.sf
}
