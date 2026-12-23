import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../../paraglide/messages'
import { BarFade } from './BarFade'
import { Capsule } from './Capsule'

/** Where a video comes from, at the bottom of the viewer. A press opens it. */
export function SourcePreview({ host, shown, url }: { host: string; shown: boolean; url: string }) {
  const insets = useSafeAreaInsets()
  // The text and not the glass, which cannot be see-through.
  const text = (pressed: boolean) => (
    <Text maxFontSizeMultiplier={1.6} numberOfLines={2} style={[styles.text, pressed && styles.pressed]}>
      {`${m.media_source()}: ${host}`}
    </Text>
  )
  return (
    <View
      accessibilityElementsHidden={!shown}
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      pointerEvents={shown ? 'box-none' : 'none'}
      style={[
        styles.place,
        Platform.OS === 'android' && styles.start,
        { paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 16, paddingRight: insets.right + 16 },
      ]}
    >
      <BarFade shown={shown} style={[StyleSheet.absoluteFill, styles.shade]} />
      <Pressable
        accessibilityRole="link"
        onPress={() => void Linking.openURL(url).catch(() => undefined)}
        style={styles.link}
        testID="source"
      >
        {({ pressed }) =>
          Platform.OS === 'ios' ? (
            <Capsule shown={shown}>{text(pressed)}</Capsule>
          ) : (
            <BarFade shown={shown}>{text(pressed)}</BarFade>
          )
        }
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  link: { justifyContent: 'center', minHeight: 48 },
  place: {
    alignItems: 'center',
    bottom: 0,
    left: 0,
    paddingTop: 32,
    position: 'absolute',
    right: 0,
  },
  pressed: { opacity: 0.5 },
  // Keeps white text on a bright photo legible.
  shade: { backgroundImage: 'linear-gradient(#00000000, #00000099 35%, #000000b3)' },
  start: { alignItems: 'flex-start' },
  text: { color: '#fff', fontSize: 15, fontWeight: '500' },
})
