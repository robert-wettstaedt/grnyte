import { useRef } from 'react'
import {
  codegenNativeCommands,
  TouchableNativeFeedback,
  type GestureResponderEvent,
  type HostInstance,
  type LayoutChangeEvent,
} from 'react-native'

interface RippleCommands {
  hotspotUpdate: (view: HostInstance, x: number, y: number) => void
  setPressed: (view: HostInstance, pressed: boolean) => void
}

/** What React Native's own `Pressable` calls for its ripple. */
const Commands = codegenNativeCommands<RippleCommands>({ supportedCommands: ['hotspotUpdate', 'setPressed'] })

/**
 * Android's ripple in a part of a button, whose own always fills its whole touch area. `press` goes on the button,
 * `onLayout` on the part, a direct child of it, and `ripple` on a view that fills the part.
 */
export function useRipple(color: string) {
  const view = useRef<HostInstance>(null)
  const part = useRef({ x: 0, y: 0 })
  return {
    onLayout: ({ nativeEvent }: LayoutChangeEvent) => {
      part.current = nativeEvent.layout
    },
    press: {
      onPressIn: ({ nativeEvent }: GestureResponderEvent) => {
        if (!view.current) return
        Commands.hotspotUpdate(
          view.current,
          nativeEvent.locationX - part.current.x,
          nativeEvent.locationY - part.current.y,
        )
        Commands.setPressed(view.current, true)
      },
      onPressOut: () => {
        if (view.current) Commands.setPressed(view.current, false)
      },
    },
    ripple: { nativeBackgroundAndroid: TouchableNativeFeedback.Ripple(color, false), ref: view },
  }
}
