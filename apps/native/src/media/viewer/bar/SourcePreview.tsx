import { HeaderHeightContext } from 'expo-router/react-navigation'
import { use } from 'react'
import { Linking, Platform, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../../paraglide/messages'
import { useWindowSize } from '../../../shell/useWindowSize'
import { PressableButton } from '../../../ui/press/PressableButton'
import { ON_PHOTO } from '../../../ui/press/usePressEffect'
import { BarFade, LOWER_SHADE } from './BarFade'
import { Capsule } from './Capsule'

type Props = {
  host: string
  /** What the video's controls take of the lower edge. They bring the shade. */
  room?: number
  shown: boolean
  url: string
}

/** Where a video comes from, at the bottom of the viewer. A press opens it. */
export function SourcePreview({ host, room = 0, shown, url }: Props) {
  const insets = useSafeAreaInsets()
  // A phone on its side has no room between the controls and the middle: up below the screen's bar, if it has one.
  const header = use(HeaderHeightContext) ?? insets.top
  const low = useWindowSize().height === 'compact'
  const above = room > 0 && low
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
        above ? { paddingTop: header + 8, top: 0 } : styles.below,
        Platform.OS === 'android' && styles.start,
        {
          paddingBottom: above ? 0 : room > 0 ? room : insets.bottom + 12,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        },
      ]}
    >
      {room === 0 && <BarFade shown={shown} style={[StyleSheet.absoluteFill, LOWER_SHADE]} />}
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
          // Up there no shade lies under it.
          <BarFade shown={shown} style={above && styles.ground}>
            {text}
          </BarFade>
        )}
      </PressableButton>
    </View>
  )
}

const styles = StyleSheet.create({
  below: { bottom: 0, paddingTop: 32 },
  ground: { backgroundColor: '#000000a6', borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  link: {
    justifyContent: 'center',
    minHeight: 48,
    // Room for the ripple around the words, which stay where they are.
    ...(Platform.OS === 'android' && { borderRadius: 24, marginHorizontal: -16, paddingHorizontal: 16 }),
  },
  place: { alignItems: 'center', left: 0, position: 'absolute', right: 0 },
  start: { alignItems: 'flex-start' },
  text: { color: '#fff', fontSize: 15, fontWeight: '500' },
})
