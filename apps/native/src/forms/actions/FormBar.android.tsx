import { Stack } from 'expo-router'
import { View } from 'react-native'
import { BackButton } from '../../button/BackButton'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import type { Bar } from './bar'
import { FormButton } from './FormButton'
import { usePress } from './usePress'

/** The way out or back, and the action as Material's filled button, a checkmark where it saves, which is never greyed out: a press says what is missing. */
export function FormBar({ action, onCancel, title, titleBelow = false }: Bar) {
  const cancel = usePress(onCancel)
  const press = usePress(action?.onPress)
  return (
    <Stack.Screen
      options={{
        headerBackVisible: false,
        headerLeft: () => (
          // The title bar leaves no room between its button and the title.
          <View style={{ marginRight: 12 }}>
            {onCancel == null ? (
              <BackButton />
            ) : (
              <RoundButton flat icon="close" label={m.common_close()} onPress={cancel} testID="formCancel" />
            )}
          </View>
        ),
        headerRight:
          action &&
          (() => (
            <FormButton
              busy={action.busy}
              destructive={action.destructive}
              icon={action.saves ? 'check' : undefined}
              inline
              label={action.label}
              onPress={press}
              testID="formAction"
            />
          )),
        headerTitle: titleBelow ? '' : title,
        // Material's title large. The stack's own is smaller and medium.
        headerTitleStyle: { fontFamily: 'sans-serif', fontSize: 22, fontWeight: '400' },
        title,
      }}
    />
  )
}
