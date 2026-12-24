import { StyleSheet, Text, View } from 'react-native'
import { Placeholder } from '../../loading/Placeholder'
import { initials } from '../../shell/tabs'
import { useTheme } from '../../theme/useTheme'

export const AVATAR = 40

/** A climber's letter on a disc, as the Profile tab draws the reader's. Without a name yet, a placeholder. */
export function Avatar({ name }: { name: string | undefined }) {
  const { tint } = useTheme()
  if (name == null) return <Placeholder style={styles.disc} />
  return (
    <View style={[styles.disc, styles.centered]}>
      <View style={[StyleSheet.absoluteFill, styles.disc, { backgroundColor: tint, opacity: 0.22 }]} />
      {/* A picture of the person, so it keeps its size when the text grows. */}
      <Text allowFontScaling={false} style={{ color: tint, fontSize: 17, fontWeight: '700' }}>
        {initials(name).charAt(0)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  centered: { alignItems: 'center', justifyContent: 'center' },
  disc: { borderRadius: AVATAR / 2, height: AVATAR, width: AVATAR },
})
