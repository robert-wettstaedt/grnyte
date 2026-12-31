import { Stack } from 'expo-router'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { BackButton } from '../../button/BackButton'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import { IN, OUT } from '../fields/fade/durations'
import type { Bar } from './bar'
import { FormButton } from './FormButton'
import { usePress } from './usePress'

/** The way out or back, and the action as Material's filled button, a checkmark where it saves, which is never greyed out: a press says what is missing. */
export function FormBar({ action, cleared, indicator, onCancel, onClear, title, titleBelow = false, waiting }: Bar) {
  const cancel = usePress(onCancel)
  const clear = usePress(onClear ?? undefined)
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
        headerRight: waiting
          ? () => <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>{indicator}</View>
          : action &&
            (() => (
              <View style={{ alignItems: 'center', flexDirection: 'row', gap: 4 }}>
                {/* Its room stays: the bar lays out again when a button goes, and the checkmark is gone for a frame. */}
                {onClear !== undefined && (
                  <Animated.View
                    importantForAccessibility={onClear ? 'auto' : 'no-hide-descendants'}
                    pointerEvents={onClear ? 'auto' : 'none'}
                    style={{
                      opacity: onClear ? 1 : 0,
                      transitionDuration: onClear ? IN : OUT,
                      transitionProperty: 'opacity',
                    }}
                  >
                    <FormButton
                      inline
                      label={m.form_clear()}
                      onPress={clear}
                      quiet
                      said={`${m.form_clear()}, ${cleared ?? title}`}
                      testID="formClear"
                    />
                  </Animated.View>
                )}
                <FormButton
                  busy={action.busy}
                  destructive={action.destructive}
                  icon={action.saves ? 'check' : undefined}
                  inline
                  label={action.label}
                  onPress={press}
                  testID="formAction"
                />
              </View>
            )),
        headerTitle: titleBelow ? '' : title,
        // Material's title large. The stack's own is smaller and medium.
        headerTitleStyle: { fontFamily: 'sans-serif', fontSize: 22, fontWeight: '400' },
        title,
      }}
    />
  )
}
