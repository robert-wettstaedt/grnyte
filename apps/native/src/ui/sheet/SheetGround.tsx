import type { ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useTheme } from '../../theme/useTheme'

/** What the list stands on: the surface, not quite solid, so a photo enlarged past its room shows through it. */
export function SheetGround({ children, style }: { children: ReactNode; style: StyleProp<ViewStyle> }) {
  const { surface } = useTheme()
  // No glass: over the black page it turns grey-violet under dark text.
  return <View style={[style, { backgroundColor: `${surface.slice(0, 7)}d9` }]}>{children}</View>
}
