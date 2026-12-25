import { createContext, use } from 'react'
import type { Locale } from '../../paraglide/runtime'
import type { Flows } from '../flows'

/** What the root layout gives the signed-out pages: a route takes no props. */
export interface SignedOutRoot {
  /** The session ended by itself: the welcome page says so. */
  endedByItself?: boolean
  flows: Pick<Flows, 'choosePassword' | 'confirm' | 'forgot' | 'resend' | 'signIn' | 'signUp'>
  locale: Locale
  /** `newAccount`: an address was just confirmed, so the profile step comes next. */
  onSignedIn: (newAccount: boolean) => void
  /** Nothing but the signed-out pages has shown since the app's start: the welcome page then plays its entrance. */
  opensApp: boolean
}

export const RootContext = createContext<SignedOutRoot | undefined>(undefined)

export function useRoot(): SignedOutRoot {
  const root = use(RootContext)
  if (root == null) throw new Error('a signed-out page outside the signed-out stack')
  return root
}
