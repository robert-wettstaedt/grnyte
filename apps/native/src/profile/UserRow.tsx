import { StyleSheet, View } from 'react-native'
import { m } from '../paraglide/messages'
import { ThemedText } from '../theme/ThemedText'
import { Avatar } from './Avatar'

interface Props {
  /** Without it, because the device has not got it, "Someone". */
  name: string | undefined
  /** What stands at the end of the row, such as the emoji the person gave. */
  trailing?: string
}

/** One person in a list. */
export function UserRow({ name, trailing }: Props) {
  const shown = name || m.profile_unknown()
  return (
    <View accessibilityLabel={trailing == null ? shown : `${shown}, ${trailing}`} accessible style={styles.row}>
      <Avatar name={shown} />
      <ThemedText numberOfLines={2} style={styles.name}>
        {shown}
      </ThemedText>
      {trailing != null && <ThemedText style={styles.trailing}>{trailing}</ThemedText>}
    </View>
  )
}

const styles = StyleSheet.create({
  name: { flex: 1, fontSize: 17, lineHeight: 22 },
  row: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  trailing: { fontSize: 20, lineHeight: 26 },
})
