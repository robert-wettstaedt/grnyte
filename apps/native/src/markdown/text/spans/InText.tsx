import type { ReactNode } from 'react'
import { Platform, Text, useWindowDimensions, View } from 'react-native'
import type { Look } from '../look'

/** A view inside a line of text, centred on its capitals. It may be taller than they are: the line does not grow. */
export function InText({ children, look, words }: { children: ReactNode; look: Look; words: string }) {
  const { fontScale } = useWindowDimensions()
  const { fontSize = 16, lineHeight = fontSize * 1.2 } = look.text
  const ios = Platform.OS === 'ios'
  // iOS grows a heading less than the text (its `dynamicTypeRamp`), about this much.
  const scale = ios && fontSize > 16 ? fontScale ** 0.8 : fontScale
  // iOS puts the view at the bottom of the line, a default font's descender up, and not on the baseline as Android does.
  const lift = ios ? (lineHeight / 2 - fontSize * 0.355) * scale - 2.8 : 0
  return (
    <>
      {/* What a screen reader says and what is copied, as a view has no words in the text. First, or a line that starts
          with the view loses its height and alignment on iOS. Much smaller, and a heading there rounds the size to none and draws them at the default one. */}
      <Text allowFontScaling={false} style={{ color: 'transparent', fontSize: 0.4 }}>
        {words}
      </Text>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={{ height: fontSize * 0.7 * scale, justifyContent: 'center', transform: [{ translateY: -lift }] }}
      >
        {children}
      </View>
    </>
  )
}
