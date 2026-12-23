import en from '@grnyte/shared/messages/en'
import type { IconName } from '@grnyte/shared/theme/icons'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import { useAnnounce } from '../a11y/useAnnounce'
import { ToastSurface, useToastColors } from './surface'
import type { Toast, ToastType } from './toast'

const MARK: Record<ToastType, IconName | undefined> = {
  error: 'alert-triangle',
  info: undefined,
  success: 'check',
  warning: 'alert-triangle',
}

export function ToastCard({ onAct, onClose, toast }: { onAct: () => void; onClose: () => void; toast: Toast }) {
  const colors = useToastColors()
  useAnnounce(toast.title)
  const mark = MARK[toast.type]
  return (
    <ToastSurface>
      <View style={styles.row}>
        {mark == null ? null : <Icon color={colors.text} name={mark} size={20} />}
        <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.title, { color: colors.text }]}>
          {toast.title}
        </Text>
        {toast.action == null ? null : (
          <Pressable
            accessibilityLabel={toast.action.label}
            accessibilityRole="button"
            accessibilityState={{ busy: toast.busy, disabled: toast.busy }}
            disabled={toast.busy}
            onPress={onAct}
            style={({ pressed }) => [styles.action, pressed && styles.pressed]}
            testID="toastAction"
          >
            {/* The label keeps its room under the spinner, so the toast does not change its width. */}
            <Text
              maxFontSizeMultiplier={MAX_TEXT_SCALE}
              style={[styles.actionLabel, { color: colors.action, opacity: toast.busy ? 0 : 1 }]}
            >
              {toast.action.label}
            </Text>
            {toast.busy ? <ActivityIndicator color={colors.action} style={StyleSheet.absoluteFill} /> : null}
          </Pressable>
        )}
        <Pressable
          accessibilityLabel={en.common_close}
          accessibilityRole="button"
          onPress={onClose}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          testID="toastClose"
        >
          <Icon color={colors.text} name="close" size={18} />
        </Pressable>
      </View>
    </ToastSurface>
  )
}

const styles = StyleSheet.create({
  action: { justifyContent: 'center', minHeight: 48, minWidth: 48, paddingHorizontal: 12 },
  actionLabel: { fontSize: 15, fontWeight: '600', textAlign: 'center' },
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  pressed: { opacity: 0.6 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 52, paddingLeft: 18, paddingRight: 2 },
  title: { flex: 1, fontSize: 15, fontWeight: '500', paddingVertical: 12 },
})
