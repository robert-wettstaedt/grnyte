import type { ReactNode } from 'react'
import { Pressable, StyleSheet, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native'
import { PressGround } from './PressGround'
import { usePressEffect } from './usePressEffect'

interface Props extends Omit<
  PressableProps,
  'android_ripple' | 'children' | 'onPressIn' | 'onPressOut' | 'pointerEvents' | 'style' | 'unstable_pressDelay'
> {
  children: ReactNode
  /** Its round corners clip the effect. */
  style?: StyleProp<ViewStyle>
}

/** A row, or a link on a line of its own (`LINK_ROOM`), that answers a press as the system's rows do. Nothing inside it
 *  can be pressed by itself: a row with links in it takes `usePressEffect`, as `ToggleRow` does. */
export function PressableRow({ children, onPress, style, ...props }: Props) {
  const { light, press } = usePressEffect()
  return (
    <Pressable
      {...props}
      {...press}
      // A frame later, as Android's own views do: a page that opens would hold back the ripple until it is there.
      onPress={onPress && ((event) => void requestAnimationFrame(() => onPress(event)))}
      style={[style, styles.clipped]}
    >
      <PressGround light={light} />
      {children}
      {/* Takes the touch, or a ripple starts where the finger is in the touched text, not in the row. `box-only`
          would do that too, but then TalkBack does not find the row under a finger. */}
      <View collapsable={false} style={StyleSheet.absoluteFill} />
    </Pressable>
  )
}

const styles = StyleSheet.create({ clipped: { overflow: 'hidden' } })
