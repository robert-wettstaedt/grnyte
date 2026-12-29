import { StyleSheet, View } from 'react-native'
import type { SwitchingProps } from '../look/look'
import { DIMMED } from '../look/useTileLook.android'
import { counts } from './counts'
import { FadingFace } from './FadingFace.android'

/** What a tile that switches shows, over its button: the two faces fade into each other. */
export function SwitchingFace({ count, selected, ...props }: SwitchingProps) {
  const { off, on } = counts(selected, count)
  return (
    // Only seen: the button below takes the press and says the name.
    <View
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.faces, { opacity: props.onPress ? 1 : DIMMED }]}
    >
      <FadingFace {...props} count={off} selected={false} shown={!selected} />
      <FadingFace {...props} count={on} selected shown={selected} />
    </View>
  )
}

const styles = StyleSheet.create({ faces: { overflow: 'hidden' } })
