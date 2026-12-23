import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, View } from 'react-native'
import { Icon } from '../../../icons/Icon'

/** An icon in the middle of a page without a picture. */
export function CenterIcon({ name }: { name: IconName }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.icon]}>
      <Icon color="#fff" name={name} />
    </View>
  )
}

const styles = StyleSheet.create({
  icon: { alignItems: 'center', justifyContent: 'center' },
})
