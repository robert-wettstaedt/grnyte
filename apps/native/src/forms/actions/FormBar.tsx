import { Stack } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { Bar } from './bar'

/** Icons as in the system's own forms. An action that destroys is a plain word, never the prominent one. */
export function FormBar({ action, onCancel, title }: Bar) {
  const colors = useTheme()
  return (
    <>
      <Stack.Screen options={{ title }} />
      {onCancel != null && (
        <Stack.Toolbar placement="left">
          <Stack.Toolbar.Button icon={nativeIcon('close')} onPress={onCancel}>
            {m.common_cancel()}
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      )}
      {action != null && (
        <Stack.Toolbar placement="right">
          {action.busy ? (
            <Stack.Toolbar.View>
              <View
                accessibilityLabel={action.label}
                accessibilityRole="button"
                accessibilityState={{ busy: true, disabled: true }}
                accessible
                // iOS adds 4 points on each side. A wider view turns the checkmark's circle into an oval.
                style={{ alignItems: 'center', height: 36, justifyContent: 'center', width: 36 }}
              >
                <ActivityIndicator color={colors.tint} />
              </View>
            </Stack.Toolbar.View>
          ) : (
            <Stack.Toolbar.Button
              disabled={action.incomplete}
              icon={action.saves ? nativeIcon('check') : undefined}
              onPress={action.onPress}
              tintColor={action.destructive ? colors.error : colors.tint}
              variant={action.destructive ? undefined : 'prominent'}
            >
              {action.label}
            </Stack.Toolbar.Button>
          )}
        </Stack.Toolbar>
      )}
    </>
  )
}
