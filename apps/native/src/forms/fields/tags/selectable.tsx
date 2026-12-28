import { Icon } from '@expo/ui'
import type { ListItemProps } from '@expo/ui'
import { accessibilityAddTraits, font, opacity } from '@expo/ui/swift-ui/modifiers'
import { DynamicColorIOS } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { IOS_ROLES } from '../../../theme/roles'

/** The tint, as the system draws its own checkmarks. Expo UI's `Icon` does not take it from the `Host`. */
const TINT = DynamicColorIOS({ dark: IOS_ROLES.dark.tint, light: IOS_ROLES.light.tint })
/** The checkmark grows with the text beside it. A `size` would keep it as it is. */
const BODY = font({ textStyle: 'body' })

/** What a `ListItem` needs to be chosen by a tap, beside others, and to show and say that it is. */
export const selectable = (selected: boolean, onPress: () => void): Partial<ListItemProps> => ({
  // Always one modifier: when the list grew back after a second tap, the row lost its name for VoiceOver.
  modifiers: [accessibilityAddTraits(selected ? ['isSelected'] : [])],
  onPress,
  // There but clear while not chosen: a long name would wrap differently once the checkmark took its space.
  trailing: <Icon color={TINT} modifiers={[BODY, opacity(selected ? 1 : 0)]} name={nativeIcon('check')} />,
})
