import type { Answer, Api, Refusal } from './api'
import { solve, type Challenge, type DeriveKey } from './proofOfWork'

/** The mailed code being asked for. `resendToken` is the sign-up's, so a resend does not flag the account. */
export interface CodeStep {
  email: string
  resendToken?: string
  /** A reset's code, confirmed and resent on the reset endpoints. */
  reset: boolean
}

/** A session as the app API hands it over. */
export interface Session {
  access_token: string
  refresh_token: string
}

/** Where a step of the signed-out flow leads. */
export type Step =
  | (CodeStep & { kind: 'code' })
  | { email: string; kind: 'forgotPassword' }
  | { kind: 'choosePassword'; reset: boolean; session: Session }
  | { kind: 'refused'; refusal: Refusal }
  | { kind: 'signedIn' }

type CodeAnswer = { next: 'choosePassword' | 'forgotPassword' | 'profile'; session?: Session }

interface FlowAuth {
  getSession(): Promise<{ data: { session: null | { access_token: string } }; error?: null | ServiceError }>
  setSession(session: Session): Promise<{ error: unknown }>
  signInWithPassword(credentials: {
    email: string
    password: string
  }): Promise<{ data?: { user?: null | { app_metadata?: unknown } }; error: null | ServiceError }>
  signOut(options: { scope: 'local' }): Promise<unknown>
}
type ServiceError = { code?: string; name?: string; status?: number }
type Unconfirmed = { alreadyConfirmed?: true; confirm?: string; resendToken?: string }

const refused = (refusal: Refusal): Step => ({ kind: 'refused', refusal })
const UNEXPECTED = { code: 'auth_unexpectedError' }

/** What the auth service's own refusals say; anything else is the generic line. */
const SERVICE_LINES: Record<string, string> = {
  invalid_credentials: 'auth_invalidCredentials',
  over_email_send_rate_limit: 'auth_rateLimited',
  over_request_rate_limit: 'auth_rateLimited',
}

export type Flows = ReturnType<typeof createFlows>

/** The signed-out flows and the profile step, over the app API and the auth client. */
export function createFlows({ api, auth, deriveKey }: { api: Api; auth: FlowAuth; deriveKey: DeriveKey }) {
  /** A POST with a freshly solved challenge: sign-up, resend and forgot password take no other bot check. */
  const guarded = async <T>(path: string, body: Record<string, unknown>): Promise<Answer<T>> => {
    const challenge = await api<Challenge>('challenge')
    if (!challenge.ok) return challenge
    const proofOfWork = await solve(challenge.data, deriveKey).catch(() => undefined)
    if (proofOfWork == null) return { ok: false, refusal: UNEXPECTED }
    return api<T>(path, { body: { ...body, proofOfWork } })
  }

  /** Stores the session on the device, which signs the app in. */
  const hold = async (session: Session): Promise<Step> => {
    const { error } = await auth.setSession(session).catch(() => ({ error: UNEXPECTED }))
    if (error != null) return refused(UNEXPECTED)
    saved = confirmed = undefined
    return { kind: 'signedIn' }
  }

  /** Server steps that went through: a retry after the session could not be stored must not repeat one. */
  let saved: undefined | { password: string; session: Session }
  let confirmed: undefined | { answer: CodeAnswer; key: string }

  const attempt = async (email: string, password: string): Promise<'unconfirmed' | Step> => {
    const { data, error } = await auth
      .signInWithPassword({ email, password })
      .catch(() => ({ data: undefined, error: {} as ServiceError }))
    if (error == null) {
      // As the web's `isContested`: the password may be a stranger's, so its owner resets it.
      if ((data?.user?.app_metadata as undefined | { contested_signup?: unknown })?.contested_signup == null) {
        return { kind: 'signedIn' }
      }
      await auth.signOut({ scope: 'local' }).catch(() => undefined)
      return { email, kind: 'forgotPassword' }
    }
    return error.code === 'email_not_confirmed' ? 'unconfirmed' : refused(serviceRefusal(error))
  }

  /** The password in NFC, then once as entered if that form is refused: an account may hold either. */
  const passwordSignIn = async (email: string, password: string): Promise<'unconfirmed' | Step> => {
    const nfc = password.normalize('NFC')
    const first = await attempt(email, nfc)
    const wrong =
      first !== 'unconfirmed' && first.kind === 'refused' && first.refusal.code === 'auth_invalidCredentials'
    return wrong && nfc !== password ? attempt(email, password) : first
  }

  return {
    /** Saves the password a confirmed code asks for, then signs in with the code's session. */
    choosePassword: async (session: Session, password: string): Promise<Step> => {
      if (saved?.session !== session || saved.password !== password) {
        const answer = await api('password/new', { body: { password }, token: session.access_token })
        if (!answer.ok) return refused(answer.refusal)
        saved = { password, session }
      }
      return hold(session)
    },

    completeProfile: async (profile: { gradingScale: 'FB' | 'V'; username: string }): Promise<Answer<unknown>> => {
      const held = await auth.getSession().catch(() => undefined)
      const token = held?.data.session?.access_token
      // A renewal that failed leaves no session here, and the stored one as it was.
      if (token == null && held?.error != null) return { ok: false, refusal: serviceRefusal(held.error) }
      if (token == null) return { ok: false, refusal: { code: 'auth_sessionEnded' } }
      return api('profile', { body: profile, token })
    },

    confirm: async ({ email, reset }: CodeStep, code: string): Promise<Step> => {
      const key = `${reset}:${email}:${code}`
      if (confirmed?.key !== key) {
        const answer = await api<CodeAnswer>(reset ? 'password/reset/confirm' : 'signup/confirm', {
          body: { code, email },
        })
        if (!answer.ok) return refused(answer.refusal)
        confirmed = { answer: answer.data, key }
      }
      const { next, session } = confirmed.answer
      // A contested account whose password could not be replaced: its owner resets it.
      if (next === 'forgotPassword' || session == null) return { email, kind: 'forgotPassword' }
      return next === 'choosePassword' ? { kind: 'choosePassword', reset, session } : hold(session)
    },

    /** Answers alike for every address. */
    forgot: async (email: string): Promise<Step> => {
      const answer = await guarded('password/forgot', { email })
      return answer.ok ? { email, kind: 'code', reset: true } : refused(answer.refusal)
    },

    resend: ({ email, resendToken, reset }: CodeStep): Promise<Answer<unknown>> =>
      reset ? guarded('password/forgot', { email }) : guarded('signup/resend', { email, resendToken }),

    /** An unconfirmed account with the right password gets a new code; grnyte's endpoint takes the password as entered. */
    signIn: async (email: string, password: string): Promise<Step> => {
      const first = await passwordSignIn(email, password)
      if (first !== 'unconfirmed') return first
      const answer = await api<Unconfirmed>('signin/unconfirmed', { body: { email, password } })
      if (!answer.ok) return refused(answer.refusal)
      const { confirm, resendToken } = answer.data
      if (confirm != null) return { email: confirm, kind: 'code', resendToken, reset: false }
      // Confirmed in the meantime.
      const again = await passwordSignIn(email, password)
      return again === 'unconfirmed' ? refused(UNEXPECTED) : again
    },

    signUp: async (email: string, password: string): Promise<Step> => {
      const answer = await guarded<{ resendToken: string }>('signup', { email, password })
      if (!answer.ok) return refused(answer.refusal)
      return { email, kind: 'code', resendToken: answer.data.resendToken, reset: false }
    },
  }
}

/** The client names an outage (502, say) as it names no answer at all; only the second is offline. */
function serviceRefusal({ code = '', name, status }: ServiceError): Refusal {
  if (name === 'AuthRetryableFetchError' && status === 0) return { code: 'error_offline_title' }
  return { code: SERVICE_LINES[code] ?? UNEXPECTED.code }
}
