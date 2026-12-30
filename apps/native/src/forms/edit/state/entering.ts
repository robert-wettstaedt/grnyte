import { createContext, use, useEffect, useLayoutEffect, useState } from 'react'
import { Keyboard, Platform } from 'react-native'

interface Entering {
  /** A text got or lost the focus. */
  focus: (name: string, on: boolean) => void
  /** Something else that holds a draft of a field began or ended. */
  hold: (name: string, on: boolean) => void
}

/** Given by an edit form. What enters one of its fields tells it so: a field is not taken over meanwhile. */
export const EnteringContext = createContext<Entering | null>(null)

/** Tells the form that the field `name` is being entered while `on`. With the commit: the form gets the value in the same one. */
export function useEntering(name: string, on: boolean) {
  const form = use(EnteringContext)
  useLayoutEffect(() => {
    if (!on) return
    form?.hold(name, true)
    return () => form?.hold(name, false)
  }, [form, name, on])
}

/** The fields of a form that are being entered. */
export function useEnteringFields() {
  const [held, setHeld] = useState<readonly string[]>([])
  const [focused, setFocused] = useState<string>()
  const [context] = useState<Entering>(() => ({
    // The next field can report before the last one does.
    focus: (name, on) => setFocused((last) => (on ? name : last === name ? undefined : last)),
    hold: (name, on) =>
      setHeld((last) => (on ? [...last, name] : last.filter((_, index) => index !== last.indexOf(name)))),
  }))
  // iOS does not report that a row scrolled away lost the focus to the closed keyboard.
  useEffect(() => {
    if (Platform.OS !== 'ios') return
    const hidden = Keyboard.addListener('keyboardDidHide', () => setFocused(undefined))
    return () => hidden.remove()
  }, [])
  return { context, entering: (name: string) => name === focused || held.includes(name) }
}
