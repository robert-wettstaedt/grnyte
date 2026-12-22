// fallow-ignore-file unused-file -- the first caller is the toolbar of the action row (#1325)
import { ICONS, type SymbolIconName } from '@grnyte/shared/theme/icons'
import type { SFSymbol } from 'expo-symbols'

/** For a native control (toolbar button, menu): the SF Symbol's name here, a vector drawable on Android. */
export function nativeIcon(name: SymbolIconName): number | SFSymbol {
  return ICONS[name].sf
}
