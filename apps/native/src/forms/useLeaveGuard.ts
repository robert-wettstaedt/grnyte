import en from '@grnyte/shared/messages/en'
import { useNavigation, usePreventRemove, useRouter, type Href } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { BackHandler, Keyboard } from 'react-native'
import { confirm } from '../ui/confirm/confirm'

/**
 * The ways out of a form. While `dirty`, every one but `finish` asks first: Cancel, the sheet's swipe and Android's
 * back. Call it once per form, where its values live: the page, or the layout of a form with steps.
 */
export function useLeaveGuard(dirty: boolean) {
  const navigation = useNavigation()
  const router = useRouter()
  const [leaving, setLeaving] = useState(false)
  const guarded = dirty && !leaving
  /** A form opened by a link from a closed app has nothing behind it. */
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
  const release = usePreventRemove(guarded, ({ repeat }) => {
    // Each attempt asks anew and only the newest counts: a question iOS failed to show would lock the form.
    const question = {}
    asking.current = question
    // Else iOS raises it again when the question closes, over a form that is leaving.
    Keyboard.dismiss()
    void confirm({ action: en.form_discard, destructive: true, sheet: true, title: en.form_leaveConfirm }).then(
      (answer) => {
        if (asking.current !== question) return
        asking.current = undefined
        if (answer == null) return held.current()
        gone.current = true
        setLeaving(true)
        const behind = navigation.canGoBack()
        repeat()
        // `repeat` lifts the guard, but cannot replay the way to the start page.
        if (!behind) leave()
      },
    )
  })
  return {
    cancel: () => leave(),
    /** After a save: closes the form, onto `to` if given. */
    finish: (to?: Href) => {
      const close = () => {
        setLeaving(true)
        release()
        leave(to)
      }
      // Discarded while the save ran: the person has moved on.
      if (gone.current) return
      if (asking.current) held.current = close
      else close()
    },
  }
}
