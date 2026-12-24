import { passwordSchema } from '@grnyte/shared/forms/account'
import { useState } from 'react'
import { FormButton } from '../../forms/actions/FormButton'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { useFormCheck } from '../../forms/useFormCheck'
import { m } from '../../paraglide/messages'
import type { Refusal } from '../api'
import { AuthPage } from '../ui/AuthPage'
import { rule } from '../ui/rule'
import { useSubmit } from '../ui/useSubmit'

const PASSWORD = rule(passwordSchema, 'password')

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
  const { busy, refusal, submit } = useSubmit(async (word: string) => PASSWORD(word) ?? onSubmit(word))
  const action = {
    busy,
    incomplete: password === '',
    label: reset ? m.auth_savePassword() : m.auth_codeContinue(),
    onPress: () => void submit(password),
  }
  const form = useFormCheck(action, refusal)
  return (
    <AuthPage
      form={form}
      links={<FormButton label={m.auth_backToSignIn()} onPress={onSignIn} quiet testID="signIn" />}
      subtitle={reset ? m.auth_newPasswordSubtitle() : m.auth_chooseSubtitle()}
      title={reset ? m.auth_newPasswordTitle() : m.auth_chooseTitle()}
    >
      <FieldGroup>
        <TextField
          autoFocus
          check={PASSWORD}
          hint={m.auth_passwordHint()}
          kind="newPassword"
          label={m.auth_newPassword()}
          name="password"
          onChangeText={setPassword}
          onSubmit={form.press}
          placeholder={m.auth_passwordPlaceholder()}
          value={password}
        />
      </FieldGroup>
    </AuthPage>
  )
}
