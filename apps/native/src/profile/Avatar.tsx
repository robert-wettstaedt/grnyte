import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../icons/Icon'
import { Placeholder } from '../loading/Placeholder'
import { initials } from '../shell/tabs'
import { useTheme } from '../theme/useTheme'

/** Its size in a row. */
export const ROW_AVATAR = 40

/** A climber's letter on a disc, as the Profile tab draws the reader's. Without a name yet, a placeholder; `null` is someone who can
 *  no longer be named. */
export function Avatar({ name, size = ROW_AVATAR }: { name: null | string | undefined; size?: number }) {
  const { tint } = useTheme()
  const disc = { borderRadius: size / 2, height: size, width: size }
  if (name === undefined) return <Placeholder style={disc} />
  return (
    <View style={[disc, styles.centered]}>
      <View style={[StyleSheet.absoluteFill, disc, { backgroundColor: tint, opacity: 0.22 }]} />
      {name === null ? (
        <Icon color={tint} name="user" size={size * 0.6} />
      ) : (
        // A picture of the person, so it keeps its size when the text grows.
        <Text allowFontScaling={false} style={{ color: tint, fontSize: size * 0.425, fontWeight: '700' }}>
          {initials(name).charAt(0)}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({ centered: { alignItems: 'center', justifyContent: 'center' } })
