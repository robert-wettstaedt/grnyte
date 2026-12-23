import type { ListItemProps } from '@expo/ui'

/** As `leading.tsx`: Material puts the choice below the name and draws no arrow. */
export const leading = (value: string, onPress: () => void): Partial<ListItemProps> => ({
  onPress,
  supportingText: value,
})
