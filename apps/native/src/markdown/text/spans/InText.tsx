import type { ReactNode } from 'react'
import { Platform, Text, View } from 'react-native'
import type { Look } from '../look'
import { OnCapitals } from './OnCapitals'

/** A view inside a line of text, centred on its capitals. It may be taller than they are: the line does not grow. */
export function InText({ children, look, words }: { children: ReactNode; look: Look; words: string }) {
  // On iOS a heading draws a smaller size at the default one.
  const fontSize = Platform.OS === 'ios' ? 0.4 : 0.1
  return (
    <>
      {/* What a screen reader says and what is copied, as a view has no words in the text. First, or a line that starts
          with the view loses its height and alignment on iOS. */}
      {/* Not quite transparent: Android takes a transparent colour for none and draws the text's own. */}
      <Text allowFontScaling={false} style={{ color: `${look.colors.text.slice(0, 7)}01`, fontSize }}>
        {words}
      </Text>
      <OnCapitals look={look}>
        {/* No height, but room to measure a label in. */}
        <View style={{ height: 200, justifyContent: 'center', marginVertical: -100 }}>{children}</View>
      </OnCapitals>
    </>
  )
}
