import { useNavigation, usePreventRemove, useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { BackHandler } from 'react-native'
import { m } from '../paraglide/messages'
import { confirm } from '../ui/confirm/confirm'

/** The guards that the newest way out ran into: closing a form from a page of it also asks the page. One answer frees all. */
let stopped: { action?: unknown; free: (() => void)[] } = { free: [] }

/**
 * The ways out of a form. While `dirty`, every one but `finish` asks first: Cancel, the sheet's swipe and Android's
 * back. Call it where the values live: the page, the layout of a form with steps, or a step that keeps its own until
 * they are applied.
 */
export function useLeaveGuard(dirty: boolean) {
  const navigation = useNavigation()
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)
  const guarded = dirty && !leaving
  /** A form opened by a link that came while the app started has nothing behind it. */
  const leave = (to?: Href) => {
    // Asked of the form's own route: the focused page may be a later step, which can go back.
    if (!navigation.canGoBack()) return router.replace(to ?? '/')
    navigation.goBack()
    if (to != null) router.push(to)
  }
  const asking = useRef<object>(undefined)
  /** A save that ended under the open question: it closes the form unless the answer does. */
  const held = useRef<() => void>(() => undefined)
  const gone = useRef(false)
  useEffect(() => {
    gone.current = false
    return () => {
      gone.current = true
      asking.current = undefined
    }
  }, [])
  // With no page behind, Android's back closes the app without asking the guard. On iOS this never fires.
  useEffect(() => {
    if (!guarded) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false
      router.replace('/')
      return true
    })
    return () => back.remove()
  }, [guarded, router])
  const lift = useRef<() => void>(() => undefined)
  const release = usePreventRemove(guarded, ({ data }) => {
    if (stopped.action !== data.action) stopped = { action: data.action, free: [] }
    const { free } = stopped
    free.push(() => {
      gone.current = true
      setLeaving(true)
      lift.current()
    })
    // Each attempt asks anew and only the newest counts: a question iOS failed to show would lock the form.
    const question = {}
    asking.current = question
    void confirm({ action: m.form_discard(), destructive: true, title: m.form_leaveConfirm() }).then((answer) => {
      if (asking.current !== question) return
      asking.current = undefined
      if (answer == null) return held.current()
      const behind = navigation.canGoBack()
      free.forEach((pass) => pass())
      // Not `repeat`: it names this page as the source, and the router then drops a `dismissTo`.
      navigation.dispatch({ ...data.action, source: data.action.source })
      // This cannot replay the way to the start page.
      if (!behind) leave()
    })
  })
  useEffect(() => {
    lift.current = release
  }, [release])
  return {
    cancel: () => leave(),
    /** After a save: closes the form, onto `to` if given. A function leaves by itself, in place of going back. */
    finish: (to?: (() => void) | Href) => {
      const close = () => {
        setLeaving(true)
        release()
        if (typeof to === 'function') to()
        else leave(to)
      }
      // Discarded while the save ran: the person has moved on.
      if (gone.current) return
      if (asking.current) held.current = close
      else close()
    },
  }
}
