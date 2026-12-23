import { useState } from 'react'
import { m } from '../../paraglide/messages'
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
      subtitle={contested ? m.auth_forgotContestedSubtitle() : m.auth_forgotCodeSubtitle()}
      title={m.auth_forgotTitle()}
    >
      <Field
        kind="email"
        label={m.auth_email()}
        name="email"
        onChangeText={setEmail}
        onSubmit={send}
        refusal={refusal}
        value={email}
      />
      <ActionButton busy={busy} label={m.auth_sendResetCode()} onPress={() => send()} testID="submit" />
      <ActionButton label={m.auth_backToSignIn()} onPress={onSignIn} quiet testID="signIn" />
    </AuthPage>
  )
}
