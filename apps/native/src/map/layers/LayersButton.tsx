import en from '@grnyte/shared/messages/en'
import { Pressable } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useMapTheme } from '../useMapTheme'

export function LayersButton({ onPress }: { onPress: () => void }) {
  const { halo, hullOutline, label } = useMapTheme()
  return (
    <Pressable
      accessibilityLabel={en.map_toggleLayers}
      accessibilityRole="button"
      onPress={onPress}
      style={{
        alignItems: 'center',
        backgroundColor: halo,
        borderColor: `${hullOutline}66`,
        borderRadius: 24,
        borderWidth: 1,
        height: 48,
        justifyContent: 'center',
        width: 48,
      }}
      testID="layers"
    >
      <Icon color={label} name="layers" />
    </Pressable>
  )
}
