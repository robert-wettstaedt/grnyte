import { formatLocalDate } from '@grnyte/shared/i18n/relativeTime'
import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { MediaFile } from '../../files'
import { BarFade } from './BarFade'
import { Capsule } from './Capsule'

/** Beside the title on each side: a button with its margins, and the capsule's own padding. */
const BESIDE = 96

/** Who uploaded the file, and when. */
export function ViewerTitle({ file: { createdAt, uploader }, shown }: { file: MediaFile; shown: boolean }) {
  // shortcut: English and never "3 days ago", until the language runtime brings the locale (#1301).
  const date = formatLocalDate(createdAt, 'en')
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  // The system lets a wide title run under its buttons.
  const maxWidth = width - insets.left - insets.right - 2 * BESIDE
  const lines = (
    <View
      accessibilityLabel={[uploader, date].filter(Boolean).join(', ')}
      accessibilityRole="header"
      accessible
      style={{ maxWidth }}
    >
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.text, styles.name]}>
        {uploader ?? date}
      </Text>
      {uploader != null && (
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.text, styles.date]}>
          {date}
        </Text>
      )}
    </View>
  )
  return Platform.OS === 'ios' ? <Capsule shown={shown}>{lines}</Capsule> : <BarFade shown={shown}>{lines}</BarFade>
}

const styles = StyleSheet.create({
  date: { fontSize: 12 },
  name: { fontSize: 16, fontWeight: '600' },
  text: { color: '#fff', textAlign: Platform.OS === 'ios' ? 'center' : 'left' },
})
