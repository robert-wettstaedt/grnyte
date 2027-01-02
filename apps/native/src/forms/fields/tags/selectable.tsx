import { Icon } from '@expo/ui'
import type { ListItemProps } from '@expo/ui'
import { accessibilityAddTraits, accessibilityLabel, font, opacity } from '@expo/ui/swift-ui/modifiers'
import { DynamicColorIOS } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { IOS_ROLES } from '../../../theme/roles'

/** The tint, as the system draws its own checkmarks. Expo UI's `Icon` does not take it from the `Host`. */
const TINT = DynamicColorIOS({ dark: IOS_ROLES.dark.tint, light: IOS_ROLES.light.tint })
/** The checkmark grows with the text beside it. A `size` would keep it as it is. */
const BODY = font({ textStyle: 'body' })

/** `one`: only one of the rows can be chosen, which Android draws as a radio button. `said`: what VoiceOver says in place
 *  of the row's texts. `before`: what TalkBack says before them, as it always reads them too. */
export type Selectable = (
  selected: boolean,
  onPress: () => void,
  options?: { before?: string; one?: boolean; said?: string },
) => Partial<ListItemProps>

/** What a `ListItem` needs to be chosen by a tap, beside others, and to show and say that it is. */
export const selectable: Selectable = (selected, onPress, { said } = {}) => ({
  // As many modifiers in both states: when the list grew back after a second tap, the row lost its name for VoiceOver.
  modifiers: [
    accessibilityAddTraits(selected ? ['isSelected'] : []),
    ...(said == null ? [] : [accessibilityLabel(said)]),
  ],
  onPress,
  // There but clear while not chosen: a long name would wrap differently once the checkmark took its space.
  trailing: <Icon color={TINT} modifiers={[BODY, opacity(selected ? 1 : 0)]} name={nativeIcon('check')} />,
})
