import { useEffect, useState } from 'react'
import { BackHandler } from 'react-native'
import { m } from '../../paraglide/messages'
import type { Locale } from '../../paraglide/runtime'
import type { Refusal } from '../api'
import type { CodeStep, Flows, Session, Step } from '../flows'
import type { LegalPage } from '../ui/TermsLine'
import { CodeScreen } from './CodeScreen'
import { ForgotPasswordScreen } from './ForgotPasswordScreen'
import { NewPasswordScreen } from './NewPasswordScreen'
import { SignInScreen } from './SignInScreen'
import { WelcomeScreen } from './WelcomeScreen'

type Page = 'createAccount' | 'forgot' | 'signIn' | 'welcome'

/** The page showing, and over it the code or the new password a step asked for. */
interface View {
  choose?: { reset: boolean; session: Session }
  code?: CodeStep
  contested?: boolean
  /** Carried back from the code to the page that asked for it. */
  email?: string
  page: Page
  /** When the code was mailed: its page starts anew when the language changes. */
  sentAt?: number
}

const CODE_SUBTITLES: Record<Page, (params: { email: string }) => string> = {
  createAccount: m.auth_codeSentTo,
  forgot: m.auth_codeSentToIfAccount,
  signIn: m.auth_codeSentToSignIn,
  welcome: () => '',
}

/**
 * The signed-out flow. Its pages replace each other; the system back button steps towards the welcome.
 * Each page is keyed by the language, the flow is not: a code stays asked for when the language changes.
 */
export function SignedOut({
  endedByItself,
  flows,
  locale,
  onOpenLegal,
  onSignedIn,
}: {
  /** The session ended by itself: the first screen says so. */
  endedByItself?: boolean
  flows: Pick<Flows, 'choosePassword' | 'confirm' | 'forgot' | 'resend' | 'signIn' | 'signUp'>
  locale: Locale
  onOpenLegal: (page: LegalPage) => void
  /** `newAccount`: an address was just confirmed, so the profile step comes next. */
  onSignedIn: (newAccount: boolean) => void
}) {
  const [view, setView] = useState<View>({ page: 'welcome' })
  const { choose, code, page } = view
  /** A call that can sign in is running: leaving its page would let a late answer sign in over a newer one. */
  const [busy, setBusy] = useState(false)
  const atStart = page === 'welcome'

  useEffect(() => {
    if (atStart) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (busy) return true
      setView((now) => {
        if (now.code != null && now.choose == null) return { ...now, code: undefined }
        return { page: now.page === 'forgot' || now.choose != null ? 'signIn' : 'welcome' }
      })
      return true
    })
    return () => back.remove()
  }, [atStart, busy])

  /** Moves to where `step` leads, or answers its refusal for the page to show. */
  const follow = async (call: () => Promise<Step>): Promise<Refusal | undefined> => {
    // A page that started anew for another language can submit again.
    if (busy) return undefined
    setBusy(true)
    const step = await call().finally(() => setBusy(false))
    if (step.kind === 'refused') return step.refusal
    if (step.kind === 'signedIn') onSignedIn(code?.reset === false)
    else if (step.kind === 'code') setView({ ...view, code: step, email: step.email, sentAt: Date.now() })
    else if (step.kind === 'choosePassword') setView({ ...view, choose: step })
    else setView({ contested: true, email: step.email, page: 'forgot' })
    return undefined
  }
  const open = (next: Page) => () => {
    if (!busy) setView({ page: next })
  }

  if (choose != null) {
    return (
      <NewPasswordScreen
        key={locale}
        onSignIn={open('signIn')}
        onSubmit={(password) => follow(() => flows.choosePassword(choose.session, password))}
        reset={choose.reset}
      />
    )
  }
  if (code != null) {
    return (
      <CodeScreen
        key={locale}
        onBack={() => {
          if (!busy) setView({ ...view, code: undefined })
        }}
        onResend={async () => {
          const answer = await flows.resend(code)
          if (answer.ok) setView((now) => ({ ...now, sentAt: Date.now() }))
          return answer.ok ? undefined : answer.refusal
        }}
        onSubmit={(digits) => follow(() => flows.confirm(code, digits))}
        sentAt={view.sentAt}
        subtitle={() => CODE_SUBTITLES[page]({ email: code.email })}
        title={page === 'signIn' ? m.auth_confirmEmailTitle : m.auth_codeTitle}
      />
    )
  }
  if (page === 'forgot') {
    return (
      <ForgotPasswordScreen
        contested={view.contested}
        email={view.email}
        key={locale}
        onSignIn={open('signIn')}
        onSubmit={(email) => follow(() => flows.forgot(email))}
      />
    )
  }
  if (page === 'welcome') {
    return (
      <WelcomeScreen
        endedByItself={endedByItself}
        key={locale}
        onCreateAccount={open('createAccount')}
        onOpenLegal={onOpenLegal}
        onSignIn={open('signIn')}
      />
    )
  }
  const create = page === 'createAccount'
  return (
    <SignInScreen
      create={create}
      email={view.email}
      // Its own fields for each of the two pages: a typed password does not cross over.
      key={`${page} ${locale}`}
      onForgot={open('forgot')}
      onOpenLegal={onOpenLegal}
      onSubmit={(email, password) =>
        follow(() => (create ? flows.signUp(email, password) : flows.signIn(email, password)))
      }
      onSwitch={open(create ? 'signIn' : 'createAccount')}
    />
  )
}
