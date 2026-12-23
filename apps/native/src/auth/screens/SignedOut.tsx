import en from '@grnyte/shared/messages/en'
import { useEffect, useState } from 'react'
import { BackHandler } from 'react-native'
import type { Refusal } from '../api'
import type { CodeStep, Flows, Session, Step } from '../flows'
import { fill } from '../message'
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
}

const CODE_SUBTITLES: Record<Page, string> = {
  createAccount: en.auth_codeSentTo,
  forgot: en.auth_codeSentToIfAccount,
  signIn: en.auth_codeSentToSignIn,
  welcome: '',
}

/** The signed-out flow. Its pages replace each other; the system back button steps towards the welcome. */
export function SignedOut({
  flows,
  notice,
  onOpenLegal,
  onSignedIn,
}: {
  flows: Pick<Flows, 'choosePassword' | 'confirm' | 'forgot' | 'resend' | 'signIn' | 'signUp'>
  /** Shown on the first screen. */
  notice?: string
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
  const follow = async (pending: Promise<Step>): Promise<Refusal | undefined> => {
    setBusy(true)
    const step = await pending.finally(() => setBusy(false))
    if (step.kind === 'refused') return step.refusal
    if (step.kind === 'signedIn') onSignedIn(code?.reset === false)
    else if (step.kind === 'code') setView({ ...view, code: step, email: step.email })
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
        onSignIn={open('signIn')}
        onSubmit={(password) => follow(flows.choosePassword(choose.session, password))}
        reset={choose.reset}
      />
    )
  }
  if (code != null) {
    return (
      <CodeScreen
        onBack={() => {
          if (!busy) setView({ ...view, code: undefined })
        }}
        onResend={async () => {
          const answer = await flows.resend(code)
          return answer.ok ? undefined : answer.refusal
        }}
        onSubmit={(digits) => follow(flows.confirm(code, digits))}
        subtitle={fill(CODE_SUBTITLES[page], { email: code.email })}
        title={page === 'signIn' ? en.auth_confirmEmailTitle : en.auth_codeTitle}
      />
    )
  }
  if (page === 'forgot') {
    return (
      <ForgotPasswordScreen
        contested={view.contested}
        email={view.email}
        onSignIn={open('signIn')}
        onSubmit={(email) => follow(flows.forgot(email))}
      />
    )
  }
  if (page === 'welcome') {
    return (
      <WelcomeScreen
        notice={notice}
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
      key={page}
      onForgot={open('forgot')}
      onOpenLegal={onOpenLegal}
      onSubmit={(email, password) => follow(create ? flows.signUp(email, password) : flows.signIn(email, password))}
      onSwitch={open(create ? 'signIn' : 'createAccount')}
    />
  )
}
