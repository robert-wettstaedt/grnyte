import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useTheme } from '../../theme/useTheme'

/** What a tile shows in place of a picture. */
export function TileNotice({ icon, text }: { icon: IconName; text?: string }) {
  const { muted } = useTheme()
  return (
    <View style={styles.notice}>
      <Icon color={muted} name={icon} />
      {text != null && (
        <Text numberOfLines={2} style={{ color: muted, fontSize: 11, textAlign: 'center' }}>
          {text}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  notice: { alignItems: 'center', flex: 1, gap: 4, justifyContent: 'center', padding: 4 },
})
