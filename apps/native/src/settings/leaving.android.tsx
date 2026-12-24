import { Icon, type ListItemProps } from '@expo/ui'
import { useMaterialColors } from '@expo/ui/jetpack-compose'
import { nativeIcon } from '../icons/nativeIcon'
import { m } from '../paraglide/messages'

/** As `leaving.tsx`: Material puts the value below the name. A hook for the palette. */
export function useLeaving() {
  const { onSurfaceVariant } = useMaterialColors()
  return (onPress: () => void, value?: string): Partial<ListItemProps> => ({
    onPress,
    supportingText: value,
    trailing: (
      <Icon
        accessibilityLabel={m.settings_opensSystem()}
        color={onSurfaceVariant}
        name={nativeIcon('external-link')}
        size={24}
      />
    ),
  })
}
