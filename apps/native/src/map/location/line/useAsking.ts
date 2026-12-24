import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AccessibilityInfo } from 'react-native'
import { m } from '../../../paraglide/messages'
import { toaster } from '../../../ui/toast/toaster'

/** Milliseconds of looking for a position before the reader hears that none came. */
const PATIENCE = 15_000

interface Asking {
  /** The words of a distance, once one is known. */
  answer: string
  /** Whether one will come. */
  locate: () => Promise<boolean>
  /** A position can come: the patience starts anew after a pause. */
  looking: boolean
  /** The line offers a distance, on the place in front: a wait ends with it, with an answer or without. */
  offered: boolean
}

/** The press on "Show distance" and the wait for its answer. */
export function useAsking({ answer, locate, looking, offered }: Asking) {
  const [waiting, setWaiting] = useState(false)
  /** A screen reader's focus stood on the button that the answer replaces: the answer is read out. */
  const awaited = useRef(false)
  if (waiting && !offered) setWaiting(false)

  const giveUp = useEffectEvent(() => {
    awaited.current = false
    setWaiting(false)
    toaster.create({ title: m.map_locationTimeout(), type: 'error' })
  })
  useEffect(() => {
    if (!waiting || !looking) return
    const patience = setTimeout(giveUp, PATIENCE)
    return () => clearTimeout(patience)
  }, [looking, waiting])

  useEffect(() => {
    if (!awaited.current || offered) return
    awaited.current = false
    if (answer !== '') AccessibilityInfo.announceForAccessibility(answer)
  }, [answer, offered])

  async function ask() {
    awaited.current = true
    const coming = await locate()
    if (!coming) awaited.current = false
    setWaiting(coming)
  }

  return { ask: () => void ask(), waiting }
}
