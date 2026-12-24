import { Platform, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { BarFade } from './BarFade'
import { Capsule } from './Capsule'

/** Beside the title on each side: a button with its margins, and the capsule's own padding. */
const BESIDE = 96

type Props = {
  /** A second, smaller line. */
  detail?: string
  shown?: boolean
  title: string
}

/** A title in the system's bar over a page that is black in both themes: in glass on iOS, plain on Android. */
export function BarTitle({ detail, shown = true, title }: Props) {
  const { width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  // The system lets a wide title run under its buttons.
  const maxWidth = width - insets.left - insets.right - 2 * BESIDE
  const lines = (
    <View
      accessibilityLabel={[title, detail].filter(Boolean).join(', ')}
      accessibilityRole="header"
      accessible
      style={{ maxWidth }}
    >
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.text, styles.title]}>
        {title}
      </Text>
      {detail != null && (
        <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.text, styles.detail]}>
          {detail}
        </Text>
      )}
    </View>
  )
  return Platform.OS === 'ios' ? <Capsule shown={shown}>{lines}</Capsule> : <BarFade shown={shown}>{lines}</BarFade>
}

const styles = StyleSheet.create({
  detail: { fontSize: 12 },
  text: { color: '#fff', textAlign: Platform.OS === 'ios' ? 'center' : 'left' },
  title: { fontSize: 16, fontWeight: '600' },
})
