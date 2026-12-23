import type { Meta, StoryObj } from '@storybook/react-native'
import type { Step } from '../flows'
import { nothing } from '../story.harness'
import { SignedOut } from './SignedOut'

const SESSION = { access_token: 'a', refresh_token: 'r' }
const code = (email: string, reset: boolean): Step => ({ email, kind: 'code', reset })

/** Every password is "unconfirmed", the code 00000000 is wrong, and a reset asks for a new password. */
const meta = {
  args: {
    flows: {
      choosePassword: async () => ({ kind: 'refused', refusal: { code: 'auth_passwordBreached', field: 'password' } }),
      confirm: async ({ email, reset }, digits) => {
        if (digits === '00000000') return { kind: 'refused', refusal: { code: 'auth_codeWrong', field: 'code' } }
        return reset ? { kind: 'choosePassword', reset, session: SESSION } : { email, kind: 'forgotPassword' }
      },
      forgot: async (email) => code(email, true),
      resend: async () => ({ data: undefined, ok: true }),
      signIn: async (email) => code(email, false),
      signUp: async (email) => code(email, false),
    },
    locale: 'en',
    onOpenLegal: nothing,
    onSignedIn: nothing,
  },
  component: SignedOut,
} satisfies Meta<typeof SignedOut>

export default meta

export const Walkthrough: StoryObj<typeof meta> = {}
