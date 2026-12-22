import en from '@grnyte/shared/messages/en'
import { Text, View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import { cardFor, type PushView } from './push'
import { PushActions } from './PushActions'

interface Props {
  /** A page opened for something else: the card retires once dismissed and shows no state. Settings always shows it. */
  dismissible?: boolean
  onDismiss: () => void
  /** Brings up the system's prompt and registers. */
  onEnable: () => Promise<unknown>
  onOpenSettings: () => void
  view: PushView
}

const TEXTS = {
  denied: { body: en.push_deniedBodyApp, title: en.push_deniedTitle },
  prompt: { body: en.push_promptBody, title: en.push_promptTitle },
  unavailable: { body: en.push_unavailable, title: undefined },
}

/**
 * The ask before the system's prompt, and what shows while notifications are off or cannot arrive.
 * The system asks once, so only the button here may bring its prompt up.
 */
export function PushSetup({ dismissible = false, onDismiss, onEnable, onOpenSettings, view }: Props) {
  const colors = useTheme()
  const state = cardFor(view, dismissible)
  if (state == null) return null
  const { body, title } = TEXTS[state]
  return (
    <View
      // Dashed: an offer above lists of solid cards, as in the web app.
      style={{
        backgroundColor: colors.background,
        borderColor: colors.border,
        borderRadius: 16,
        borderStyle: 'dashed',
        borderWidth: 1,
        gap: 12,
        padding: 16,
      }}
      testID={`push-${state}`}
    >
      <View style={{ gap: 4 }}>
        {title == null ? null : (
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 17, fontWeight: '600' }}>
            {title}
          </Text>
        )}
        <Text style={{ color: colors.muted, fontSize: 15 }}>{body}</Text>
      </View>
      <PushActions
        dismissible={dismissible}
        onDismiss={onDismiss}
        onEnable={onEnable}
        onOpenSettings={onOpenSettings}
        state={state}
      />
    </View>
  )
}
