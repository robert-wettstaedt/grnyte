import { AlertDialog, Host, Text, TextButton } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { StyleSheet } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import { confirmButtons } from './buttons'
import type { OpenRequest } from './request'

/** Android's half: Material's dialog. Back and a tap outside answer nothing, as Cancel does. */
export function ConfirmDialog({ open }: { open: OpenRequest }) {
  const { error } = useTheme()
  const { alone = false, message, title } = open.request
  // Expo's text does not take its slot's style, so each below names Material's.
  // The main action first: Material lays the confirm slot out from the right edge, then the other one.
  const [main, ...others] = confirmButtons(open.request, open.answer)
    .reverse()
    .map(({ onPress, style, text }) => (
      <TextButton colors={style === 'destructive' ? { contentColor: error } : undefined} key={text} onClick={onPress}>
        <Text style={{ typography: 'labelLarge' }}>{text}</Text>
      </TextButton>
    ))
  const text = alone ? [title, message].filter(Boolean).join('\n') : message
  return (
    <Host matchContents seedColor={BRAND_COLORS.light.tint} style={styles.host}>
      <AlertDialog onDismissRequest={() => open.answer(undefined)}>
        {alone ? null : (
          <AlertDialog.Title>
            <Text style={{ typography: 'headlineSmall' }}>{title}</Text>
          </AlertDialog.Title>
        )}
        {text == null ? null : (
          <AlertDialog.Text>
            <Text style={{ typography: 'bodyMedium' }}>{text}</Text>
          </AlertDialog.Text>
        )}
        <AlertDialog.ConfirmButton>{main}</AlertDialog.ConfirmButton>
        {others.length === 0 ? null : <AlertDialog.DismissButton>{others}</AlertDialog.DismissButton>}
      </AlertDialog>
    </Host>
  )
}

// The dialog has a window of its own, so its host takes no room in the layout.
const styles = StyleSheet.create({ host: { position: 'absolute' } })
