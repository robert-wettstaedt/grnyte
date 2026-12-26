import type { FilledIconName, IconName } from '@grnyte/shared/theme/icons'
import { SymbolView } from 'expo-symbols'
import { Platform } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { LUCIDE, MD_FILLED_PATHS, MD_PATHS } from './generated'
import { splitAlpha } from './splitAlpha'
import { symbolOf } from './symbol'

type Props = { color: string; size?: number } & (
  { filled: boolean; name: FilledIconName } | { filled?: false; name: IconName }
)

// The control around an icon carries the label.
const HIDDEN = { accessibilityElementsHidden: true, importantForAccessibility: 'no' } as const

/** The platform's symbol where the list names one, else the Lucide icon. `filled` marks an active state. */
export function Icon({ color, filled = false, name, size = 24 }: Props) {
  const symbol = symbolOf(name, filled, Platform.OS)
  if (!symbol) {
    const Lucide = LUCIDE[name]
    // A see-through color goes over the whole icon: its lines would show through each other where they cross.
    const [solid, alpha] = splitAlpha(color)
    return <Lucide {...HIDDEN} color={solid} opacity={alpha} size={size} />
  }
  if ('sf' in symbol) return <SymbolView {...HIDDEN} name={symbol.sf} size={size} tintColor={color} />
  // As a path: a Compose host at a leaf swallows the touches of the row around it.
  return (
    <Svg {...HIDDEN} height={size} viewBox="0 0 960 960" width={size}>
      <Path d={(filled ? MD_FILLED_PATHS : MD_PATHS)[symbol.md]} fill={color} />
    </Svg>
  )
}
