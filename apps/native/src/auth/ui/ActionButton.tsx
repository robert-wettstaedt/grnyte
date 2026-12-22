import { ActivityIndicator, Pressable, Text, View } from 'react-native'
import { useTheme } from '../../theme/useTheme'

/** The page's one filled action, or a text link (`quiet`) beside or below it. */
export function ActionButton({
  busy = false,
  disabled = false,
  label,
  lead,
  onPress,
  quiet = false,
  testID,
}: {
  /** Working: shows it and takes no press. */
  busy?: boolean
  disabled?: boolean
  label: string
  /** A muted line before a quiet action, as in "New here? Create account". */
  lead?: string
  onPress: () => void
  quiet?: boolean
  testID: string
}) {
  const colors = useTheme()
  const off = busy || disabled
  const button = (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole={quiet ? 'link' : 'button'}
      accessibilityState={{ busy, disabled: off }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => ({
        alignItems: 'center',
        backgroundColor: quiet ? undefined : colors.tint,
        borderRadius: 12,
        justifyContent: 'center',
        minHeight: 48,
        opacity: pressed || (off && !busy) ? 0.6 : 1,
        paddingHorizontal: quiet ? 4 : 16,
        paddingVertical: 8,
      })}
      testID={testID}
    >
      {busy ? (
        <ActivityIndicator color={quiet ? colors.tint : colors.onTint} />
      ) : (
        <Text
          style={{
            color: quiet ? colors.tint : colors.onTint,
            fontSize: quiet ? 15 : 17,
            fontWeight: '600',
            textAlign: 'center',
          }}
        >
          {label}
        </Text>
      )}
    </Pressable>
  )
  if (lead == null) return button
  return (
    <View style={{ alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'center' }}>
      <Text style={{ color: colors.muted, fontSize: 15 }}>{lead}</Text>
      {button}
    </View>
  )
}
