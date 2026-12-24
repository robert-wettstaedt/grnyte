import { Host, Text, TextButton } from '@expo/ui/jetpack-compose'
import { testID } from '@expo/ui/jetpack-compose/modifiers'
import { Stack } from 'expo-router'
import { ActivityIndicator, View } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { Bar } from './bar'
import { CloseButton } from './CloseButton'

/** A cross and Material's text button: the native toolbar here takes no text. */
export function FormBar({ action: { busy, destructive, label, onPress }, onCancel, title }: Bar) {
  const colors = useTheme()
  return (
    <Stack.Screen
      options={{
        headerLeft: onCancel && (() => <CloseButton label={m.common_close()} onPress={onCancel} />),
        headerRight: () =>
          busy ? (
            <View
              accessibilityLabel={label}
              accessibilityRole="button"
              accessibilityState={{ busy: true, disabled: true }}
              accessible
              style={{ alignItems: 'center', height: 48, justifyContent: 'center', width: 48 }}
            >
              <ActivityIndicator color={colors.tint} />
            </View>
          ) : (
            <Host matchContents>
              <TextButton
                colors={{ contentColor: destructive ? colors.error : colors.tint }}
                modifiers={[testID('formAction')]}
                onClick={onPress}
              >
                <Text>{label}</Text>
              </TextButton>
            </Host>
          ),
        headerTitle: '',
        title,
      }}
    />
  )
}
