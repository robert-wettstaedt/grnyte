import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../icons/Icon'
import { useTheme } from '../theme/useTheme'
import { initials } from './tabs'

type Props = { color: string; filled: boolean; name?: string }

/** The person's letter on a disc, solid in the open tab, and the profile icon until their name has synced. */
export function ProfileIcon({ color, filled, name }: Props) {
  const { selected } = useTheme()
  const letter = initials(name ?? '').charAt(0)
  if (letter === '') return <Icon color={color} filled={filled} name="profile" />
  const look = filled ? { ink: selected, opacity: 1 } : { ink: color, opacity: 0.22 }
  return (
    <View style={styles.icon}>
      {/* While the tab is closed, the disc of the iOS tab. The colour may carry alpha already, so the opacity is the view's. */}
      <View style={[StyleSheet.absoluteFill, styles.disc, { backgroundColor: color, opacity: look.opacity }]} />
      {/* An icon, so it keeps its size when the system text grows. */}
      <Text allowFontScaling={false} style={{ color: look.ink, fontSize: 13, fontWeight: '700' }}>
        {letter}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  disc: { borderRadius: 12 },
  icon: { alignItems: 'center', height: 24, justifyContent: 'center', width: 24 },
})
