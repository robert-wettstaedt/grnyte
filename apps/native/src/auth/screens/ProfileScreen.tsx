import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { usernameSchema } from '@grnyte/shared/forms/account'
import { useState } from 'react'
import { FormButton } from '../../forms/actions/FormButton'
import { ChoiceField } from '../../forms/fields/choice/ChoiceField'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { useFormCheck } from '../../forms/useFormCheck'
import { m } from '../../paraglide/messages'
import { getLocale } from '../../paraglide/runtime'
import type { Refusal } from '../api'
import { profileTerms } from '../message'
import { AuthPage } from '../ui/AuthPage'
import { rule } from '../ui/rule'
import { TermsLine } from '../ui/TermsLine'
import { useSubmit } from '../ui/useSubmit'
import { defaultScale } from './defaultScale'

const USERNAME = rule(usernameSchema, 'username')

/** The first-run step of an account without a profile: a username and a grade scale. */
export function ProfileScreen({
  onSignOut,
  onSubmit,
}: {
  /** The way out for somebody signed in to an account they did not mean to finish. */
  onSignOut: () => void
  onSubmit: (profile: { gradingScale: GradingScale; username: string }) => Promise<Refusal | undefined>
}) {
  const [username, setUsername] = useState('')
  const [gradingScale, setGradingScale] = useState(() => defaultScale(getLocale()))
  const { busy, refusal, submit } = useSubmit(
    async (profile: { gradingScale: GradingScale; username: string }) =>
      USERNAME(profile.username) ?? onSubmit(profile),
  )
  const action = {
    busy,
    incomplete: username.trim() === '',
    label: m.auth_profileSubmit(),
    onPress: () => void submit({ gradingScale, username: username.trim() }),
  }
  const form = useFormCheck(action, refusal)
  return (
    <AuthPage
      form={form}
      links={<FormButton label={m.settings_signOut()} onPress={onSignOut} quiet testID="signOut" />}
      subtitle={m.auth_profileSubtitle()}
      terms={<TermsLine text={profileTerms()} />}
      title={m.auth_profileTitle()}
    >
      <FieldGroup>
        <TextField
          autoFocus
          check={USERNAME}
          hint={m.auth_usernameHint()}
          kind="username"
          label={m.auth_username()}
          name="username"
          onChangeText={setUsername}
          onSubmit={form.press}
          placeholder={m.auth_usernamePlaceholder()}
          value={username}
        />
      </FieldGroup>
      <FieldGroup>
        <ChoiceField
          hint={m.auth_profileScaleHint()}
          label={m.settings_gradeScale()}
          name="scale"
          onChange={setGradingScale}
          options={[
            { label: m.settings_gradeScaleFB(), value: 'FB' },
            { label: m.settings_gradeScaleV(), value: 'V' },
          ]}
          value={gradingScale}
        />
      </FieldGroup>
    </AuthPage>
  )
}
