import { useEffect, useSyncExternalStore, type ReactNode } from 'react'
import { AppState, KeyboardAvoidingView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { usePresence } from '../motion/usePresence'
import { ToastOverlay } from './overlay'
import { ToastCard } from './ToastCard'
import { toaster } from './toaster'
import { useBottomRoom } from './useBottomRoom'

/**
 * Draws the toast, once, in the signed-in layout. It goes with it: none outlives the account it speaks of.
 * `children` stand above it in the same column, for what stays until it is answered.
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
            // One on its way out leaves its place to the next, and both slide over the same spot.
            <View key={item.id} pointerEvents="box-none" style={leaving && styles.leaving}>
              <ToastCard
                leaving={leaving}
                onAct={() => void toaster.act(item.id)}
                onClose={() => toaster.dismiss(item.id)}
                onGone={drop}
                toast={item}
              />
            </View>
          ))}
        </View>
      </KeyboardAvoidingView>
    </ToastOverlay>
  )
}

const styles = StyleSheet.create({
  fill: { alignItems: 'center', justifyContent: 'flex-end' },
  leaving: { bottom: 0, left: 16, position: 'absolute', right: 16 },
  list: { gap: 8, maxWidth: 512, paddingHorizontal: 16, width: '100%' },
})
