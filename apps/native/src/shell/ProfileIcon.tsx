import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../icons/Icon'
import { initials } from './tabs'

type Props = { color: string; name?: string }

/** The person's letter on a disc, and the profile icon until their name has synced. */
export function ProfileIcon({ color, name }: Props) {
  const letter = initials(name ?? '').charAt(0)
  if (letter === '') return <Icon color={color} name="profile" />
  return (
    <View style={styles.icon}>
      {/* The disc of the iOS tab: the colour may carry alpha already, so the opacity is the view's. */}
      <View style={[StyleSheet.absoluteFill, styles.disc, { backgroundColor: color }]} />
      {/* An icon, so it keeps its size when the system text grows. */}
      <Text allowFontScaling={false} style={{ color, fontSize: 13, fontWeight: '700' }}>
        {letter}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  disc: { borderRadius: 12, opacity: 0.22 },
  icon: { alignItems: 'center', height: 24, justifyContent: 'center', width: 24 },
})
