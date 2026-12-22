// fallow-ignore-file unused-file -- the first caller is the toolbar of the action row (#1325)
import { ICONS, type SymbolIconName } from '@grnyte/shared/theme/icons'
import type { SFSymbol } from 'expo-symbols'
import { MD_DRAWABLES } from './drawables'

/** The Material Symbol's vector drawable. The return type is the one of `nativeIcon.ts`, which TypeScript reads. */
export function nativeIcon(name: SymbolIconName): number | SFSymbol {
  return MD_DRAWABLES[ICONS[name].md]
}
