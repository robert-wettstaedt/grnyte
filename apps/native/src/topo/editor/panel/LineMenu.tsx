import { Button, Host, Image, Menu } from '@expo/ui/swift-ui'
import {
  accessibilityLabel,
  buttonStyle,
  contentShape,
  foregroundStyle,
  frame,
  shapes,
} from '@expo/ui/swift-ui/modifiers'
import type { SFSymbol } from 'expo-symbols'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import type { LineAction } from './lineActions'

/** What else can be done with the line, in the system's menu. */
export function LineMenu({ actions }: { actions: LineAction[] }) {
  const { text } = useTheme()
  return (
    <Host ignoreSafeArea="all" style={{ height: 48, width: 48 }}>
      <Menu
        label={
          <Image
            modifiers={[foregroundStyle(text), frame({ height: 48, width: 48 }), contentShape(shapes.rectangle())]}
            size={20}
            systemName={nativeIcon('more') as SFSymbol}
          />
        }
        modifiers={[buttonStyle('plain'), accessibilityLabel(m.common_more())]}
      >
        {actions.map(({ destructive, icon, label, onPress }) => (
          <Button
            key={label}
            label={label}
            onPress={onPress}
            role={destructive && 'destructive'}
            systemImage={nativeIcon(icon) as SFSymbol}
          />
        ))}
      </Menu>
    </Host>
  )
}
