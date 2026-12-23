import type { ReactNode } from 'react'
import { Text, useWindowDimensions, View } from 'react-native'
import type { Look } from '../look'

interface Props {
  checked?: boolean | null
  children: ReactNode
  look: Look
  /** A number; without one the item has a bullet. */
  marker?: string
  /** What a screen reader calls the checkbox. */
  words?: string
}

/** An entry of a list, a task list or the footnotes. */
export function Item({ checked, children, look, marker, words }: Props) {
  const minWidth = 20 * useWindowDimensions().fontScale
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {checked == null ? (
        <Text aria-hidden={marker == null} style={[look.text, { minWidth, textAlign: 'right' }]}>
          {marker ?? '•'}
        </Text>
      ) : (
        <View
          accessibilityLabel={words}
          accessibilityRole="checkbox"
          accessibilityState={{ checked, disabled: true }}
          accessible
          style={{ minWidth }}
        >
          <Text style={[look.text, { textAlign: 'right' }]}>{checked ? '☑' : '☐'}</Text>
        </View>
      )}
      <View style={{ flex: 1, gap: 4 }}>{children}</View>
    </View>
  )
}
