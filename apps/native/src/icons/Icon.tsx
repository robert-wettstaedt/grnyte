import type { FilledIconName, IconName, SymbolIconName } from '@grnyte/shared/theme/icons'
import { SymbolView } from 'expo-symbols'
import { Image, Platform } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { LUCIDE, MD_FILLED_PATHS, MD_PATHS } from './generated'
import { nativeIcon } from './nativeIcon'
import { splitAlpha } from './splitAlpha'
import { compiled, symbolOf } from './symbol'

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
  // Android has a drawable for every `md`. Not in Expo UI's `Icon`: a Compose host at a leaf swallows the touches of the row around it.
  const drawable = Image.resolveAssetSource(nativeIcon(name as SymbolIconName, filled) as number)
  if (drawable && compiled(drawable.uri))
    return (
      <Image
        {...HIDDEN}
        // `source` loads in the background and leaves a symbol empty at first. `defaultSource` loads at once.
        defaultSource={drawable}
        source={drawable}
        style={{ height: size, width: size }}
        tintColor={color}
      />
    )
  return (
    <Svg {...HIDDEN} height={size} viewBox="0 0 960 960" width={size}>
      <Path d={(filled ? MD_FILLED_PATHS : MD_PATHS)[symbol.md]} fill={color} />
    </Svg>
  )
}
