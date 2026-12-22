import en from '@grnyte/shared/messages/en'
import { useState } from 'react'
import type { Refusal } from '../api'
import { blank } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { AuthPage } from '../ui/AuthPage'
import { Field } from '../ui/Field'
import { useSubmit } from '../ui/useSubmit'

export function ForgotPasswordScreen({
  contested = false,
  email: initialEmail = '',
  onSignIn,
  onSubmit,
}: {
  /** A contested sign-up's password could not be replaced: its owner resets it. */
  contested?: boolean
  email?: string
  onSignIn: () => void
  onSubmit: (email: string) => Promise<Refusal | undefined>
}) {
  const [email, setEmail] = useState(initialEmail)
  const { busy, refusal, submit } = useSubmit(async (mail: string) => blank({ email: mail }) ?? onSubmit(mail))
  const send = (typed = email) => void submit(typed.trim())
  return (
    <AuthPage
      refusal={refusal}
      subtitle={contested ? en.auth_forgotContestedSubtitle : en.auth_forgotCodeSubtitle}
      title={en.auth_forgotTitle}
    >
      <Field
        kind="email"
        label={en.auth_email}
        name="email"
        onChangeText={setEmail}
        onSubmit={send}
        refusal={refusal}
        value={email}
      />
      <ActionButton busy={busy} label={en.auth_sendResetCode} onPress={() => send()} testID="submit" />
      <ActionButton label={en.auth_backToSignIn} onPress={onSignIn} quiet testID="signIn" />
    </AuthPage>
  )
}
