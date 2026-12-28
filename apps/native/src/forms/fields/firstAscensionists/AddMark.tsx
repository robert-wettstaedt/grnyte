import { Icon } from '@expo/ui'
import { font } from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'

/** The plus in the place of the checkmark that comes with the tap, growing with the text as that one does. */
export function AddMark() {
  const { tint } = useTheme()
  return <Icon color={tint} modifiers={[font({ textStyle: 'body' })]} name={nativeIcon('plus')} />
}
