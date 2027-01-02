import { Host, Image } from '@expo/ui/swift-ui'
import { font, foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { View } from 'react-native'
import { useTheme } from '../theme/useTheme'

/** The mark before a row that can be ticked: the system's circle, filled once it is. The row says it to VoiceOver. */
export function SelectMark({ selected }: { selected: boolean }) {
  const { muted, tint } = useTheme()
  return (
    <View accessibilityElementsHidden pointerEvents="none">
      <Host matchContents>
        <Image
          modifiers={[font({ size: 22 }), foregroundStyle(selected ? tint : muted)]}
          systemName={selected ? 'checkmark.circle.fill' : 'circle'}
        />
      </Host>
    </View>
  )
}
