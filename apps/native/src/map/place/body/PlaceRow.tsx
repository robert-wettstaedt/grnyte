import { Pressable, StyleSheet, View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'

interface Props {
  name: string
  /** Left out, the row leads nowhere and is plain text. */
  onPress?: () => void
}

/** One line that names a place, as tall as a finger needs, and opens it. */
export function PlaceRow({ name, onPress }: Props) {
  const { border, muted, selected } = useTheme()
  const text = (
    <>
      <ThemedText style={{ flex: 1, fontSize: 17, lineHeight: 22 }}>{name}</ThemedText>
      {onPress != null && <Icon color={muted} name="chevron-right" size={16} />}
    </>
  )
  const line = [styles.row, { borderColor: border }]
  if (onPress == null) return <View style={line}>{text}</View>
  return (
    <Pressable
      accessibilityLabel={name}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [line, pressed && { backgroundColor: selected }]}
    >
      {text}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: 'row',
    gap: 8,
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
})
