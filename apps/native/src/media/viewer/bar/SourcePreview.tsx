import { Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../../paraglide/messages'
import { PressableButton } from '../../../ui/press/PressableButton'
import { ON_PHOTO } from '../../../ui/press/usePressEffect'
import { BarFade } from './BarFade'
import { Capsule } from './Capsule'

/** Where a video comes from, at the bottom of the viewer. A press opens it. */
export function SourcePreview({ host, shown, url }: { host: string; shown: boolean; url: string }) {
  const insets = useSafeAreaInsets()
  const text = (
    <Text maxFontSizeMultiplier={1.6} numberOfLines={2} style={styles.text}>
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
      <PressableButton
        accessibilityRole="link"
        atOnce
        // The glass answers.
        dim={1}
        onPress={() => void Linking.openURL(url).catch(() => undefined)}
        ripple={ON_PHOTO}
        style={styles.link}
        testID="source"
      >
        {Platform.OS === 'ios' ? (
          <Capsule interactive shown={shown}>
            {text}
          </Capsule>
        ) : (
          <BarFade shown={shown}>{text}</BarFade>
        )}
      </PressableButton>
    </View>
  )
}

const styles = StyleSheet.create({
  link: {
    justifyContent: 'center',
    minHeight: 48,
    // Room for the ripple around the words, which stay where they are.
    ...(Platform.OS === 'android' && { borderRadius: 24, marginHorizontal: -16, paddingHorizontal: 16 }),
  },
  place: {
    alignItems: 'center',
    bottom: 0,
    left: 0,
    paddingTop: 32,
    position: 'absolute',
    right: 0,
  },
  // Keeps white text on a bright photo legible.
  shade: { backgroundImage: 'linear-gradient(#00000000, #00000099 35%, #000000b3)' },
  start: { alignItems: 'flex-start' },
  text: { color: '#fff', fontSize: 15, fontWeight: '500' },
})
