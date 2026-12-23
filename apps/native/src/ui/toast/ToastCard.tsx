import en from '@grnyte/shared/messages/en'
import type { IconName } from '@grnyte/shared/theme/icons'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import { useAnnounce } from '../a11y/useAnnounce'
import { ToastSurface, useToastColors } from './surface'
import type { Toast, ToastType } from './toast'
import { ToastAction } from './ToastAction'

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
          <ToastAction busy={toast.busy} label={toast.action.label} onPress={onAct} testID="toastAction" />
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
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  pressed: { opacity: 0.6 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 52, paddingLeft: 18, paddingRight: 2 },
  title: { flex: 1, fontSize: 15, fontWeight: '500', paddingVertical: 12 },
})
