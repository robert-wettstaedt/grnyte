import { ICONS, type SymbolIconName } from '@grnyte/shared/theme/icons'
import type { SFSymbol } from 'expo-symbols'
import { MD_DRAWABLES, MD_FILLED_DRAWABLES } from './drawables'

/** The Material Symbol's vector drawable. The return type is the one of `nativeIcon.ts`, which TypeScript reads. */
export function nativeIcon(name: SymbolIconName, filled = false): number | SFSymbol {
  const { md } = ICONS[name]
  return (filled && MD_FILLED_DRAWABLES[md]) || MD_DRAWABLES[md]
}
