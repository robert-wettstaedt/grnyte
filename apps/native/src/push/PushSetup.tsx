import { Text, useWindowDimensions, View } from 'react-native'
import { m } from '../paraglide/messages'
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
  denied: { body: m.push_deniedBodyApp, title: m.push_deniedTitle },
  prompt: { body: m.push_promptBody, title: m.push_promptTitle },
  unavailable: { body: m.push_unavailable, title: undefined },
}

/**
 * The ask before the system's prompt, and what shows while notifications are off or cannot arrive.
 * The system asks once, so only the button here may bring its prompt up.
 */
export function PushSetup({ dismissible = false, onDismiss, onEnable, onOpenSettings, view }: Props) {
  const colors = useTheme()
  const { scale } = useWindowDimensions()
  const state = cardFor(view, dismissible)
  if (state == null) return null
  const { body, title } = TEXTS[state]
  return (
    <View
      // Android turns a mounted dashed border solid at a new display density.
      key={scale}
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
            {title()}
          </Text>
        )}
        <Text style={{ color: colors.muted, fontSize: 15 }}>{body()}</Text>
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
