import type { Meta, StoryObj } from '@storybook/react-native'
import { FormButton } from '../../forms/actions/FormButton'
import { createClaim } from '../../forms/fields/check/CheckContext'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { termsAgree } from '../message'
import { nothing } from '../story.harness'
import { AuthPage } from './AuthPage'
import { TermsLine } from './TermsLine'

const form = (action: { busy?: boolean; incomplete?: boolean }) => ({
  action: { ...action, label: 'Sign in', onPress: nothing },
  check: { asked: 0, claim: createClaim() },
  press: nothing,
  target: undefined,
})

const meta = {
  args: {
    children: (
      <FieldGroup>
        <TextField kind="email" label="Email" name="email" onChangeText={nothing} value="" />
      </FieldGroup>
    ),
    form: form({}),
    links: <FormButton label="Forgot password" onPress={nothing} quiet testID="forgot" />,
    subtitle: 'Sign in to your areas, topos and session logs.',
    terms: <TermsLine text={termsAgree()} />,
    title: 'Sign in',
  },
  component: AuthPage,
} satisfies Meta<typeof AuthPage>

export default meta
type Story = StoryObj<typeof meta>

export const Plain: Story = {}
export const Incomplete: Story = { args: { form: form({ incomplete: true }) } }
export const Working: Story = { args: { form: form({ busy: true }) } }
