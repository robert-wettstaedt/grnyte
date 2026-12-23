import type { ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import type { Look } from '../look'

/** Centres a view without height on the capitals of the line it is in, which does not grow. */
export function OnCapitals({ children, look }: { children: ReactNode; look: Look }) {
  const { fontScale } = useWindowDimensions()
  const { fontSize = 16, lineHeight = fontSize * 1.2 } = look.text
  // A heading grows less than the text (its `dynamicTypeRamp`), about this much.
  const scale = fontSize > 16 ? fontScale ** 0.8 : fontScale
  // iOS puts the view at the bottom of the line, a default font's descender up, and not on the baseline.
  const lift = (lineHeight / 2 - fontSize * 0.355) * scale - 2.8
  return (
    <View
      accessibilityElementsHidden
      style={{ height: fontSize * 0.7 * scale, justifyContent: 'center', transform: [{ translateY: -lift }] }}
    >
      {children}
    </View>
  )
}
