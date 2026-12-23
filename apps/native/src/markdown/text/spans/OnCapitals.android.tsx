import type { ReactNode } from 'react'
import { Text, View } from 'react-native'
import type { Look } from '../look'

/** Centres a view without height on the capitals of the line it is in, which does not grow. */
export function OnCapitals({ children, look }: { children: ReactNode; look: Look }) {
  const { fontSize = 16 } = look.text
  return (
    <View importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row' }}>
      {/* As high as the text's size, which Android scales by a curve that only its own layout knows. */}
      <Text style={{ fontSize, lineHeight: fontSize, width: 0 }}> </Text>
      <View>
        <View style={{ flex: 0.645 }} />
        {children}
        <View style={{ flex: 0.355 }} />
      </View>
    </View>
  )
}
