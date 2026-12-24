import { usePreventRemove, useRouter } from 'expo-router'
import { use } from 'react'
import type { Refusal } from '../api'
import type { Step } from '../flows'
import { FlowContext } from './FlowContext'
import { endsSignUp, next, type Page } from './next'
import { useRoot } from './RootContext'

/** A signed-out page's part of the flow. Nothing leaves the page while one of its steps runs. */
export function useFlow(page: Page) {
  const root = useRoot()
  const { busy, held, setBusy, setHeld } = use(FlowContext)
  const router = useRouter()
  const release = usePreventRemove(busy, () => undefined)
  const unlessBusy = (move: () => void) => () => {
    if (!busy) move()
  }
  const open = (step: Step) => {
    const to = next(page, step, Date.now())
    if (to == null) return
    // The router runs the calls once the guards have seen the new state.
    setHeld(to.held)
    if (to.restart) router.dismissAll()
    for (const name of to.pages) router.push(`/signed-out/${name}`)
  }
  const arrive = (step: Step) => {
    if (step.kind === 'signedIn') root.onSignedIn(endsSignUp(held))
    open(step)
  }
  return {
    ...root,
    back: unlessBusy(() => router.back()),
    /** Moves to where a step leads, or answers its refusal for the page to show. */
    follow: async (call: () => Promise<Step>): Promise<Refusal | undefined> => {
      // A page that started anew for another language can submit again.
      if (busy) return undefined
      setBusy(true)
      const step = await call().finally(() => setBusy(false))
      if (step.kind === 'refused') return step.refusal
      release()
      arrive(step)
      return undefined
    },
    held,
    replaceBySignIn: unlessBusy(() => router.replace('/signed-out/sign-in')),
    setHeld,
    toCreateAccount: unlessBusy(() => router.replace('/signed-out/create-account')),
    toForgot: unlessBusy(() => {
      setHeld({})
      router.navigate('/signed-out/forgot')
    }),
    toSignIn: unlessBusy(() => router.dismissTo('/signed-out/sign-in')),
  }
}
