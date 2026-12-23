import { Pressable, View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { HANDLE } from '../surface'

/** The drag handle, where the system draws none. A press is the way to another height without a drag. */
export function SheetHandle({ lowered, onPress }: { lowered: boolean; onPress: () => void }) {
  const { muted } = useTheme()
  return (
    <Pressable
      accessibilityLabel={m.map_changeHeight()}
      accessibilityRole="button"
      accessibilityState={{ expanded: !lowered }}
      hitSlop={{ bottom: 12 }}
      onPress={onPress}
      style={{ alignItems: 'center', alignSelf: 'center', height: HANDLE, justifyContent: 'center', width: 96 }}
    >
      <View style={{ backgroundColor: muted, borderRadius: 2, height: 4, width: 32 }} />
    </Pressable>
  )
}
