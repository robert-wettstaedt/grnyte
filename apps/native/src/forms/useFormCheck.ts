import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, Keyboard, Platform } from 'react-native'
import type { Refusal } from '../auth/api'
import { message } from '../auth/message'
import { saveFailed } from '../feedback/haptics'
import { m } from '../paraglide/messages'
import type { Action } from './actions/bar'
import { createClaim, type Check } from './fields/check/CheckContext'
import type { Target } from './fields/check/scrollToRow'
import { showRefusal } from './showRefusal'

const NONE: Action = { label: '', onPress: () => undefined }

/** A form's check: what its fields are told, and the press that asks them before it acts. */
export function useFormCheck(action: Action = NONE, refusal: Refusal | undefined) {
  // A native control takes new props some renders late: a press must not act on older input, or twice.
  const latest = useRef(action)
  useLayoutEffect(() => {
    latest.current = action
  })
  const [asked, setAsked] = useState(0)
  const [claim] = useState(createClaim)
  const [target, setTarget] = useState<Target>()
  const taker = useRef<string>(undefined)
  // Not for a refusal without a press, such as of a code sent again: its field still has the focus.
  const shut = useRef(false)
  // Its identity is the check: a new object on any other render would take the focus again.
  const check = useMemo<Check>(
    () => ({
      asked,
      claim,
      refusal,
      show: (row) => {
        taker.current = undefined
        setTarget((last) => ({ ask: (last?.ask ?? 0) + 1, focused: false, row }))
      },
      shut: () => shut.current,
      take: (name) => {
        taker.current ??= name
        setTarget((last) => last && { ...last, focused: last.row === name })
      },
      taker: () => taker.current,
    }),
    [asked, claim, refusal],
  )
  // Runs after the fields' own effects, so a field that shows the refusal has claimed it by then.
  const tell = useEffectEvent((refused: Refusal) => {
    if (claim(check)) showRefusal(message(refused))
  })
  useEffect(() => {
    if (refusal == null) return
    if (!refusal.known) saveFailed()
    tell(refusal)
    shut.current = false
  }, [refusal])
  // A press that found an empty field ends here, without a refusal.
  useEffect(() => {
    shut.current = false
  }, [asked])
  const waiting = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(waiting.current), [])
  const press = () => {
    if (latest.current.busy || waiting.current != null) return
    // With the fields shut while busy: what is typed during a save would be lost.
    Keyboard.dismiss()
    shut.current = true
    // iOS applies a pending autocorrection only now, and the save has to hold it.
    // shortcut: a fixed wait for that change to render, until a field can say it is done.
    waiting.current = setTimeout(() => {
      waiting.current = undefined
      if (!latest.current.incomplete) return latest.current.onPress()
      setAsked((count) => count + 1)
      // TalkBack would say it twice: it reads out the field with its error as well.
      if (Platform.OS === 'ios') AccessibilityInfo.announceForAccessibility(m.form_required())
    }, 100)
  }
  return { action, check, press, target }
}
