import en from '@grnyte/shared/messages/en'
import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import { useTheme } from '../../theme/useTheme'
import type { Refusal } from '../api'
import { blank } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { AuthPage } from '../ui/AuthPage'
import { Field } from '../ui/Field'
import { TermsLine, type LegalPage } from '../ui/TermsLine'
import { useSubmit } from '../ui/useSubmit'

type Scale = 'FB' | 'V'
const SCALES: { label: string; value: Scale }[] = [
  { label: en.settings_gradeScaleFB, value: 'FB' },
  { label: en.settings_gradeScaleV, value: 'V' },
]

/** The first-run step of an account without a profile: a username and a grade scale. */
export function ProfileScreen({
  onOpenLegal,
  onSignOut,
  onSubmit,
}: {
  onOpenLegal: (page: LegalPage) => void
  /** The way out for somebody signed in to an account they did not mean to finish. */
  onSignOut: () => void
  onSubmit: (profile: { gradingScale: Scale; username: string }) => Promise<Refusal | undefined>
}) {
  const colors = useTheme()
  const [username, setUsername] = useState('')
  // By UI language as on the web, and the app is English until the language runtime lands (#1301).
  const [gradingScale, setGradingScale] = useState<Scale>('V')
  const { busy, refusal, submit } = useSubmit(
    async (profile: { gradingScale: Scale; username: string }) =>
      blank({ username: profile.username }) ?? onSubmit(profile),
  )
  const send = (typed = username) => void submit({ gradingScale, username: typed.trim() })
  return (
    <AuthPage refusal={refusal} subtitle={en.auth_profileSubtitle} title={en.auth_profileTitle}>
      <Field
        autoFocus
        hint={en.auth_usernameHint}
        kind="username"
        label={en.auth_username}
        name="username"
        onChangeText={setUsername}
        onSubmit={send}
        placeholder={en.auth_usernamePlaceholder}
        refusal={refusal}
        value={username}
      />
      <View style={{ gap: 6 }}>
        <Text style={{ color: colors.text, fontSize: 14, fontWeight: '600' }}>{en.settings_gradeScale}</Text>
        {/* shortcut: two radio buttons; Expo UI's segmented control once its release for this SDK installs. */}
        <View
          accessibilityLabel={en.settings_gradeScale}
          accessibilityRole="radiogroup"
          style={{ flexDirection: 'row', gap: 8 }}
        >
          {SCALES.map(({ label, value }) => {
            const selected = value === gradingScale
            return (
              <Pressable
                accessibilityLabel={label}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                key={value}
                onPress={() => setGradingScale(value)}
                style={{
                  alignItems: 'center',
                  backgroundColor: selected ? colors.tint : colors.surface,
                  borderColor: selected ? colors.tint : colors.border,
                  borderRadius: 12,
                  borderWidth: 1,
                  flex: 1,
                  justifyContent: 'center',
                  minHeight: 48,
                  padding: 8,
                }}
                testID={`scale-${value}`}
              >
                <Text style={{ color: selected ? colors.onTint : colors.text, fontSize: 15, fontWeight: '600' }}>
                  {label}
                </Text>
              </Pressable>
            )
          })}
        </View>
        <Text style={{ color: colors.muted, fontSize: 13 }}>{en.auth_profileScaleHint}</Text>
      </View>
      <ActionButton busy={busy} label={en.auth_profileSubmit} onPress={() => send()} testID="submit" />
      <TermsLine onOpen={onOpenLegal} text={en.auth_profileTerms} />
      <ActionButton label={en.settings_signOut} onPress={onSignOut} quiet testID="signOut" />
    </AuthPage>
  )
}
