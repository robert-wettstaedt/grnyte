import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../icons/Icon'
import { Placeholder } from '../loading/Placeholder'
import { initials } from '../shell/tabs'
import { useTheme } from '../theme/useTheme'

/** Its size in a row. */
export const ROW_AVATAR = 40

interface Props {
  /** Stands on the disc of nobody (`name: null`): a notice that no person signs takes its own. */
  icon?: IconName
  name: null | string | undefined
  size?: number
}

/** A climber's letter on a disc, as the Profile tab draws the reader's. Without a name yet, a placeholder; `null` is someone who can
 *  no longer be named. */
export function Avatar({ icon = 'user', name, size = ROW_AVATAR }: Props) {
  const { tint } = useTheme()
  const disc = { borderRadius: size / 2, height: size, width: size }
  if (name === undefined) return <Placeholder style={disc} />
  return (
    <View style={[disc, styles.centered]}>
      <View style={[StyleSheet.absoluteFill, disc, { backgroundColor: tint, opacity: 0.22 }]} />
      {name === null ? (
        <Icon color={tint} name={icon} size={size * 0.6} />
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
