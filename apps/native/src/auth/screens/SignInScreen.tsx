import { useRef, useState, type ComponentRef } from 'react'
import type { TextInput } from 'react-native'
import { m } from '../../paraglide/messages'
import type { Refusal } from '../api'
import { APP_NAME, blank, termsAgree } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { AuthPage } from '../ui/AuthPage'
import { Field } from '../ui/Field'
import { TermsLine, type LegalPage } from '../ui/TermsLine'
import { useSubmit } from '../ui/useSubmit'

/** Sign in, or with `create` the create-account page: email and password only, the username comes at the profile step. */
export function SignInScreen({
  create = false,
  email: initialEmail = '',
  onForgot,
  onOpenLegal,
  onSubmit,
  onSwitch,
}: {
  create?: boolean
  email?: string
  onForgot: () => void
  onOpenLegal: (page: LegalPage) => void
  onSubmit: (email: string, password: string) => Promise<Refusal | undefined>
  /** To the other of the two pages. */
  onSwitch: () => void
}) {
  const [email, setEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const passwordField = useRef<ComponentRef<typeof TextInput>>(null)
  const { busy, refusal, submit } = useSubmit(
    async (mail: string, word: string) => blank({ email: mail, password: word }) ?? onSubmit(mail, word),
  )
  const send = (typed = password) => void submit(email.trim(), typed)
  const title = create ? m.auth_createAccount() : m.auth_signIn()
  return (
    <AuthPage refusal={refusal} subtitle={create ? m.auth_signUpSubtitle() : m.auth_signInSubtitle()} title={title}>
      <Field
        kind="email"
        label={m.auth_email()}
        name="email"
        next={passwordField}
        onChangeText={setEmail}
        refusal={refusal}
        value={email}
      />
      <Field
        hint={create ? m.auth_passwordHint() : undefined}
        kind={create ? 'newPassword' : 'password'}
        label={m.auth_password()}
        name="password"
        onChangeText={setPassword}
        onSubmit={send}
        ref={passwordField}
        refusal={refusal}
        value={password}
      />
      <ActionButton busy={busy} label={title} onPress={() => send()} testID="submit" />
      {!create && <ActionButton label={m.auth_forgotTitle()} onPress={onForgot} quiet testID="forgot" />}
      <ActionButton
        label={create ? m.auth_signIn() : m.auth_createAccount()}
        lead={create ? m.auth_haveAccount() : m.auth_noAccount({ name: APP_NAME })}
        onPress={onSwitch}
        quiet
        testID="switch"
      />
      <TermsLine onOpen={onOpenLegal} text={termsAgree()} />
    </AuthPage>
  )
}
