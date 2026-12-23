import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../../icons/Icon'

export type Notice = { hint: string; icon: IconName; title: string }

/** Why a video has no picture. Its text stops growing where a phone on its side has no more room. */
export function PageNotice({ hint, icon, title }: Notice) {
  return (
    <View style={styles.panel}>
      <Icon color="#fff" name={icon} />
      <Text maxFontSizeMultiplier={1.6} style={styles.title}>
        {title}
      </Text>
      <Text maxFontSizeMultiplier={1.6} style={styles.hint}>
        {hint}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  hint: { color: '#ffffffcc', fontSize: 14, textAlign: 'center' },
  panel: {
    alignItems: 'center',
    alignSelf: 'center',
    flex: 1,
    gap: 12,
    justifyContent: 'center',
    maxWidth: 320,
    padding: 24,
  },
  title: { color: '#fff', fontSize: 18, fontWeight: '600', textAlign: 'center' },
})
