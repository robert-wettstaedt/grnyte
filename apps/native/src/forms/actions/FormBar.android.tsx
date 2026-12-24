import { Stack } from 'expo-router'
import { BackButton } from '../../button/BackButton'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import type { Bar } from './bar'
import { FormButton } from './FormButton'

/** The way out or back, and the action as Material's filled button, which is never greyed out: a press says what is missing. */
export function FormBar({ action: { busy, destructive, label, onPress }, onCancel, title }: Bar) {
  return (
    <Stack.Screen
      options={{
        headerBackVisible: false,
        headerLeft: () =>
          onCancel == null ? (
            <BackButton />
          ) : (
            <RoundButton flat icon="close" label={m.common_close()} onPress={onCancel} testID="formCancel" />
          ),
        headerRight: () => (
          <FormButton
            busy={busy}
            destructive={destructive}
            inline
            label={label}
            onPress={onPress}
            testID="formAction"
          />
        ),
        headerTitle: '',
        title,
      }}
    />
  )
}
