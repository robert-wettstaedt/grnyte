import { useState } from 'react'
import { m } from '../../paraglide/messages'
import type { Refusal } from '../api'
import { blank } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { AuthPage } from '../ui/AuthPage'
import { Field } from '../ui/Field'
import { useSubmit } from '../ui/useSubmit'

/** After a confirmed code: a reset's new password, or a contested sign-up's first one. */
export function NewPasswordScreen({
  onSignIn,
  onSubmit,
  reset,
}: {
  /** The way out once the code's 10 minutes are over, which no retry gets past. */
  onSignIn: () => void
  onSubmit: (password: string) => Promise<Refusal | undefined>
  reset: boolean
}) {
  const [password, setPassword] = useState('')
  const { busy, refusal, submit } = useSubmit(async (word: string) => blank({ password: word }) ?? onSubmit(word))
  const send = (typed = password) => void submit(typed)
  return (
    <AuthPage
      refusal={refusal}
      subtitle={reset ? m.auth_newPasswordSubtitle() : m.auth_chooseSubtitle()}
      title={reset ? m.auth_newPasswordTitle() : m.auth_chooseTitle()}
    >
      <Field
        autoFocus
        hint={m.auth_passwordHint()}
        kind="newPassword"
        label={m.auth_newPassword()}
        name="password"
        onChangeText={setPassword}
        onSubmit={send}
        refusal={refusal}
        value={password}
      />
      <ActionButton
        busy={busy}
        label={reset ? m.auth_savePassword() : m.auth_codeContinue()}
        onPress={() => send()}
        testID="submit"
      />
      <ActionButton label={m.auth_backToSignIn()} onPress={onSignIn} quiet testID="signIn" />
    </AuthPage>
  )
}
