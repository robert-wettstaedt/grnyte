import { Text } from '@expo/ui/swift-ui'
import { font, foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { useTheme } from '../../../theme/useTheme'

/** A row's second line. A plain text stays black there: Expo UI's own gray does not arrive. */
export function RowNote({ children }: { children: string }) {
  const { muted } = useTheme()
  return <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle(muted)]}>{children}</Text>
}
