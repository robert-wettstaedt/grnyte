import { Icon } from '@expo/ui'
import type { ListItemProps } from '@expo/ui'
import { accessibilityAddTraits } from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../../icons/nativeIcon'

/** What a `ListItem` needs to be chosen by a tap, to show a checkmark and to say that it is selected. */
export const selectable = (selected: boolean, onPress: () => void): Partial<ListItemProps> => ({
  modifiers: selected ? [accessibilityAddTraits(['isSelected'])] : [],
  onPress,
  trailing: selected ? <Icon name={nativeIcon('check')} size={17} /> : undefined,
})
