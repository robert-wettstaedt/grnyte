import { Host, SnackbarHost, type SnackbarHostRef } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useEffect, useRef } from 'react'
import { StyleSheet } from 'react-native'
import type { ToastCard as Card } from './ToastCard'

/** Android's half: Material's snackbar, which fades in and speaks by itself. The toaster keeps its time and closes it. */
export function ToastCard({ leaving, onAct, onClose, onGone, toast }: Parameters<typeof Card>[0]) {
  const host = useRef<SnackbarHostRef>(null)
  const asked = useRef(false)
  const left = useRef(false)
  const { action, busy, id, title } = toast

  useEffect(() => {
    if (!leaving) return
    left.current = true
    onGone(id)
  }, [id, leaving, onGone])

  // Compose refuses it before the host is drawn once, which its first layout tells.
  const show = () => {
    // Its Undo runs: it was covered since, and would offer the Undo again.
    if (busy || asked.current || host.current == null) return
    asked.current = true
    host.current
      .showSnackbar({ actionLabel: action?.label, duration: 'indefinite', message: title, withDismissAction: true })
      .then((result) => {
        if (result === 'actionPerformed') onAct()
        else if (!left.current) onClose()
      })
      .catch((cause: unknown) => {
        // Compose ends the call when the card goes. A covered Undo comes back, so that must not close it.
        if (left.current) return
        console.error('[toast] not shown', cause)
        onClose()
      })
  }

  return (
    <Host
      matchContents={{ vertical: true }}
      onLayoutContent={show}
      seedColor={BRAND_COLORS.light.tint}
      style={styles.host}
    >
      <SnackbarHost ref={host} />
    </Host>
  )
}

// Material's snackbar brings 12 dp of its own on each side.
const styles = StyleSheet.create({ host: { margin: -12 } })
