import { passwordSchema } from '@grnyte/shared/forms/account'
import { useRef, useState } from 'react'
import { FormButton } from '../../forms/actions/FormButton'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import type { FieldRef } from '../../forms/fields/text/field'
import { TextField } from '../../forms/fields/text/TextField'
import { useFormCheck } from '../../forms/useFormCheck'
import { m } from '../../paraglide/messages'
import type { Refusal } from '../api'
import { APP_NAME, termsAgree } from '../message'
import { AuthPage } from '../ui/AuthPage'
import { rule } from '../ui/rule'
import { TermsLine } from '../ui/TermsLine'
import { useSubmit } from '../ui/useSubmit'

const PASSWORD = rule(passwordSchema, 'password')

/** Sign in, or with `create` the create-account page: email and password only, the username comes at the profile step. */
export function SignInScreen({
  create = false,
  email: initialEmail = '',
  onForgot,
  onSubmit,
  onSwitch,
}: {
  create?: boolean
  email?: string
  /** Sign in only. */
  onForgot?: () => void
  onSubmit: (email: string, password: string) => Promise<Refusal | undefined>
  /** To the other of the two pages. */
  onSwitch: () => void
}) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const passwordField = useRef<FieldRef>(null)
  const { busy, refusal, submit } = useSubmit(async (mail: string, word: string) => {
    if (create) return PASSWORD(word) ?? onSubmit(mail, word)
    const refused = await onSubmit(mail, word)
    // Which of the two was wrong stays unsaid, and the password is the one to type again.
    return refused?.code === 'auth_invalidCredentials' ? { ...refused, field: 'password' } : refused
  })
  const title = create ? m.auth_createAccount() : m.auth_signIn()
  const action = {
    busy,
    incomplete: email.trim() === '' || password === '',
    label: title,
    onPress: () => void submit(email.trim(), password),
  }
  const form = useFormCheck(action, refusal)
  return (
    <AuthPage
      form={form}
      links={
        <>
          {onForgot && <FormButton label={m.auth_forgotTitle()} onPress={onForgot} quiet testID="forgot" />}
          <FormButton
            label={create ? m.auth_signIn() : m.auth_createAccount()}
            lead={create ? m.auth_haveAccount() : m.auth_noAccount({ name: APP_NAME })}
            onPress={onSwitch}
            quiet
            testID="switch"
          />
        </>
      }
      subtitle={create ? m.auth_signUpSubtitle() : m.auth_signInSubtitle()}
      terms={<TermsLine text={termsAgree()} />}
      title={title}
    >
      <FieldGroup>
        <TextField
          kind="email"
          label={m.auth_email()}
          name="email"
          next={passwordField}
          onChangeText={setEmail}
          placeholder="you@example.com"
          value={email}
        />
        <TextField
          check={create ? PASSWORD : undefined}
          hint={create ? m.auth_passwordHint() : undefined}
          kind={create ? 'newPassword' : 'password'}
          label={m.auth_password()}
          name="password"
          onChangeText={setPassword}
          onSubmit={form.press}
          placeholder={m.auth_passwordPlaceholder()}
          ref={passwordField}
          value={password}
        />
      </FieldGroup>
    </AuthPage>
  )
}
