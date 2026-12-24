import { useState } from 'react'
import { FormButton } from '../../forms/actions/FormButton'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { useFormCheck } from '../../forms/useFormCheck'
import { m } from '../../paraglide/messages'
import type { Refusal } from '../api'
import { AuthPage } from '../ui/AuthPage'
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
  const { busy, refusal, submit } = useSubmit(onSubmit)
  const action = {
    busy,
    incomplete: email.trim() === '',
    label: m.auth_sendResetCode(),
    onPress: () => void submit(email.trim()),
  }
  const form = useFormCheck(action, refusal)
  return (
    <AuthPage
      form={form}
      links={<FormButton label={m.auth_backToSignIn()} onPress={onSignIn} quiet testID="signIn" />}
      subtitle={contested ? m.auth_forgotContestedSubtitle() : m.auth_forgotCodeSubtitle()}
      title={m.auth_forgotTitle()}
    >
      <FieldGroup>
        <TextField
          kind="email"
          label={m.auth_email()}
          name="email"
          onChangeText={setEmail}
          onSubmit={form.press}
          placeholder="you@example.com"
          value={email}
        />
      </FieldGroup>
    </AuthPage>
  )
}
