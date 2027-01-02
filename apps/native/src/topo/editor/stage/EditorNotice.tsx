import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { NOTICE } from '../../../theme/roles'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'

/** What the editor has to say above the photo, such as that a save was refused. */
export function EditorNotice({ text }: { text: string }) {
  return (
    <View accessibilityLiveRegion="polite" accessibilityRole="alert" accessible style={styles.notice}>
      <Icon color={NOTICE.ink} name="alert-triangle" size={20} />
      <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.text}>
        {text}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  notice: {
    alignItems: 'center',
    backgroundColor: NOTICE.ground,
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  text: { color: NOTICE.ink, flex: 1, fontSize: 14, fontWeight: '500', lineHeight: 19 },
})
