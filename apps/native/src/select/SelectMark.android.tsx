import { Checkbox, Host } from '@expo/ui/jetpack-compose'
import { View } from 'react-native'
import { useTheme } from '../theme/useTheme'

/** Material's checkbox, which takes no touch: the row around it does, and says it to TalkBack. */
export function SelectMark({ selected }: { selected: boolean }) {
  const { muted, onTint, tint } = useTheme()
  return (
    <View importantForAccessibility="no-hide-descendants" pointerEvents="none">
      <Host matchContents>
        <Checkbox colors={{ checkedColor: tint, checkmarkColor: onTint, uncheckedColor: muted }} value={selected} />
      </Host>
    </View>
  )
}
