import en from '@grnyte/shared/messages/en'
import { useState } from 'react'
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
      subtitle={reset ? en.auth_newPasswordSubtitle : en.auth_chooseSubtitle}
      title={reset ? en.auth_newPasswordTitle : en.auth_chooseTitle}
    >
      <Field
        autoFocus
        hint={en.auth_passwordHint}
        kind="newPassword"
        label={en.auth_newPassword}
        name="password"
        onChangeText={setPassword}
        onSubmit={send}
        refusal={refusal}
        value={password}
      />
      <ActionButton
        busy={busy}
        label={reset ? en.auth_savePassword : en.auth_codeContinue}
        onPress={() => send()}
        testID="submit"
      />
      <ActionButton label={en.auth_backToSignIn} onPress={onSignIn} quiet testID="signIn" />
    </AuthPage>
  )
}
