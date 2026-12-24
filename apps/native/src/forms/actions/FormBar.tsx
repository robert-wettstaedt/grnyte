import { Stack } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { Bar } from './bar'

/** Icons as in the system's own forms. An action that destroys is a plain word, never the prominent one. */
export function FormBar({ action: { busy, destructive, incomplete, label, onPress, saves }, onCancel, title }: Bar) {
  const colors = useTheme()
  return (
    <>
      <Stack.Screen options={{ headerTitle: '', title }} />
      {onCancel != null && (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button icon={nativeIcon('close')} onPress={onCancel}>
            {m.common_cancel()}
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      )}
      <Stack.Toolbar placement="right">
        {busy ? (
          <Stack.Toolbar.View>
            <View
              accessibilityLabel={label}
              accessibilityRole="button"
              accessibilityState={{ busy: true, disabled: true }}
              accessible
              style={{ alignItems: 'center', height: 44, justifyContent: 'center', width: 44 }}
            >
              <ActivityIndicator color={colors.tint} />
            </View>
          </Stack.Toolbar.View>
        ) : (
          <Stack.Toolbar.Button
            disabled={incomplete}
            icon={saves ? nativeIcon('check') : undefined}
            onPress={onPress}
            tintColor={destructive ? colors.error : colors.tint}
            variant={destructive ? undefined : 'prominent'}
          >
            {label}
          </Stack.Toolbar.Button>
        )}
      </Stack.Toolbar>
    </>
  )
}
