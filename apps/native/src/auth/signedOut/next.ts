import type { CodeStep, Session, Step } from '../flows'

/** What the flow knows between two pages. In memory only: route parameters end up in links. */
export interface Held {
  choose?: { reset: boolean; session: Session }
  /** `from` is the page that asked for it, `sentAt` when it was mailed. A locked one takes no more tries. */
  code?: CodeStep & { from: Page; locked?: boolean; sentAt: number }
  /** A contested sign-up's password could not be replaced: its owner resets it. */
  contested?: boolean
  /** For the page that asked for a code, which starts anew when the language changes. */
  email?: string
}

/** The pages in `src/app/signed-out/` above the welcome page, by route name. */
export type Page = 'code' | 'create-account' | 'forgot' | 'new-password' | 'sign-in'

/** Whether signing in now ends a sign-up: its code, or the password chosen after it, came with no reset. */
export const endsSignUp = (held: Held) => (held.choose ?? held.code)?.reset === false

/** Where a step leads: what is held then, and the pages to open, from the welcome page up with `restart`. */
export function next(from: Page, step: Step, now: number): undefined | { held: Held; pages: Page[]; restart: boolean } {
  switch (step.kind) {
    case 'choosePassword':
      return { held: { choose: step }, pages: ['sign-in', 'new-password'], restart: true }
    case 'code':
      return { held: { code: { ...step, from, sentAt: now }, email: step.email }, pages: ['code'], restart: false }
    case 'forgotPassword':
      return { held: { contested: true, email: step.email }, pages: ['sign-in', 'forgot'], restart: true }
    default:
      return undefined
  }
}
