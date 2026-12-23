import en from '@grnyte/shared/messages/en'
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AccessibilityInfo, Keyboard } from 'react-native'
import type { Refusal } from '../auth/api'
import { message } from '../auth/message'
import { saveFailed } from '../feedback/haptics'
import type { Action } from './bar'
import { CheckContext, createClaim, type Check } from './fields/CheckContext'
import { FormBar } from './FormBar'
import { FormBody } from './FormBody'
import { showRefusal } from './showRefusal'

/** A form in the `(modals)` group, or one step of it: the platform's top bar over a group of fields. */
export function FormScreen({
  action,
  children,
  onCancel,
  refusal,
  title,
}: {
  action: Action
  /** Fields from `fields/`. */
  children: ReactNode
  /** Left out on a later step, whose bar carries the system's back button instead. */
  onCancel?: () => void
  /** Shown at the field it names, or in a dialog when no field of the page has that name. */
  refusal?: Refusal
  title: string
}) {
  // The native bar takes new props some renders late: a press must not act on older input, or twice.
  const latest = useRef(action)
  useLayoutEffect(() => {
    latest.current = action
  })
  const [asked, setAsked] = useState(0)
  const [claim] = useState(createClaim)
  // Its identity is the check: a new object on any other render would take the focus again.
  const check = useMemo<Check>(() => ({ asked, claim, refusal }), [asked, claim, refusal])
  // Runs after the fields' own effects, so a field that shows the refusal has claimed it by then.
  const tell = useEffectEvent((refused: Refusal) => {
    if (claim(check)) showRefusal(message(refused))
  })
  useEffect(() => {
    if (refusal == null) return
    saveFailed()
    tell(refusal)
  }, [refusal])
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(waiting.current), [])
  const press = () => {
    if (latest.current.busy || waiting.current != null) return
    // With the fields shut while busy: what is typed during a save would be lost.
    Keyboard.dismiss()
    // iOS applies a pending autocorrection only now, and the save has to hold it.
    // shortcut: a fixed wait for that change to render, until a field can say it is done.
    waiting.current = setTimeout(() => {
      waiting.current = undefined
      if (!latest.current.incomplete) return latest.current.onPress()
      setAsked((count) => count + 1)
      AccessibilityInfo.announceForAccessibility(en.form_required)
    }, 100)
  }
  return (
    <>
      <FormBody busy={action.busy ?? false} title={title}>
        <CheckContext value={check}>{children}</CheckContext>
      </FormBody>
      <FormBar action={{ ...action, onPress: press }} onCancel={onCancel} title={title} />
    </>
  )
}
