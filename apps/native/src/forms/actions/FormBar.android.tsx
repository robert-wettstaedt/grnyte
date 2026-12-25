import { Stack } from 'expo-router'
import { BackButton } from '../../button/BackButton'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import type { Bar } from './bar'
import { FormButton } from './FormButton'

/** The way out or back, and the action as Material's filled button, which is never greyed out: a press says what is missing. */
export function FormBar({ action, onCancel, shown = false, title }: Bar) {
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
        headerRight:
          action &&
          (() => (
            <FormButton
              busy={action.busy}
              destructive={action.destructive}
              inline
              label={action.label}
              onPress={action.onPress}
              testID="formAction"
            />
          )),
        headerTitle: shown ? title : '',
        title,
      }}
    />
  )
}
