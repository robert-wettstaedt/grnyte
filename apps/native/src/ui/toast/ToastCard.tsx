import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import { useAnnounce } from '../a11y/useAnnounce'
import { Slide } from '../motion/Slide'
import { PressableButton } from '../press/PressableButton'
import { ToastSurface, useToastColors } from './surface'
import type { Toast, ToastType } from './toast'
import { ToastAction } from './ToastAction'

const MARK: Record<ToastType, IconName | undefined> = {
  error: 'alert-triangle',
  info: undefined,
  success: 'check',
  warning: 'alert-triangle',
}

/** Slides in, and out once `leaving`. A swipe down is its close button. */
export function ToastCard({
  leaving,
  onAct,
  onClose,
  onGone,
  toast,
}: {
  leaving: boolean
  onAct: () => void
  onClose: () => void
  onGone: (id: number) => void
  toast: Toast
}) {
  const colors = useToastColors()
  useAnnounce(toast.title)
  const mark = MARK[toast.type]
  return (
    <Slide from={400} id={toast.id} leaving={leaving} onGone={onGone} onSwipe={onClose}>
      <ToastSurface>
        <View style={styles.row}>
          {mark == null ? null : <Icon color={colors.text} name={mark} size={20} />}
          <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.title, { color: colors.text }]}>
            {toast.title}
          </Text>
          {toast.action == null ? null : (
            <ToastAction atOnce busy={toast.busy} label={toast.action.label} onPress={onAct} testID="toastAction" />
          )}
          <PressableButton
            accessibilityLabel={m.common_close()}
            accessibilityRole="button"
            atOnce
            onPress={onClose}
            round
            style={styles.close}
            testID="toastClose"
          >
            <Icon color={colors.text} name="close" size={18} />
          </PressableButton>
        </View>
      </ToastSurface>
    </Slide>
  )
}

const styles = StyleSheet.create({
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: 52, paddingLeft: 18, paddingRight: 2 },
  title: { flex: 1, fontSize: 15, fontWeight: '500', paddingVertical: 12 },
})
