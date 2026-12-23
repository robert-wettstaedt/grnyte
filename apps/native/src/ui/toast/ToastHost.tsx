import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { AppState, KeyboardAvoidingView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Slide } from '../motion/Slide'
import { usePresence } from '../motion/usePresence'
import { ToastOverlay } from './overlay'
import { ToastCard } from './ToastCard'
import { toaster } from './toaster'
import { useBottomRoom } from './useBottomRoom'

/**
 * Draws the toasts, once, in the signed-in layout. They go with it: none outlives the account it speaks of.
 * `children` stand above them in the same column, for what stays until it is answered.
 */
export function ToastHost({ children }: { children?: ReactNode }) {
  const visible = useSyncExternalStore(toaster.subscribe, toaster.visible)
  const { drop, present } = usePresence(visible)
  const { left, right } = useSafeAreaInsets()
  const room = useBottomRoom()
  useEffect(() => {
    const away = AppState.addEventListener('change', (state) =>
      state === 'active' ? toaster.resume() : toaster.pause(),
    )
    return () => {
      away.remove()
      toaster.clear()
    }
  }, [])

  // Mounted without toasts too: the view hears of a keyboard only as it opens.
  return (
    <ToastOverlay>
      {/* The keyboard covers the bottom room, so only its height above that lifts the toasts. */}
      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={-room}
        pointerEvents="box-none"
        style={[StyleSheet.absoluteFill, styles.fill, { paddingLeft: left, paddingRight: right }]}
      >
        <View pointerEvents="box-none" style={[styles.list, { marginBottom: room + 12 }]}>
          {children}
          {present.map(({ item, leaving }) => (
            <Slide from={400} id={item.id} key={item.id} leaving={leaving} onGone={drop}>
              <ToastCard
                onAct={() => void toaster.act(item.id)}
                onClose={() => toaster.dismiss(item.id)}
                toast={item}
              />
            </Slide>
          ))}
        </View>
      </KeyboardAvoidingView>
    </ToastOverlay>
  )
}

const styles = StyleSheet.create({
  fill: { alignItems: 'center', justifyContent: 'flex-end' },
  list: { gap: 8, maxWidth: 512, paddingHorizontal: 16, width: '100%' },
})
