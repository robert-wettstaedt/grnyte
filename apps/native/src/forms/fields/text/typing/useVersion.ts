import type { ObservableState } from '@expo/ui'
import { useEffectEvent, useLayoutEffect, useRef, useState } from 'react'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import { IN, OUT } from '../../fade/durations'

interface Swap {
  /** The native field holds the version's text now, and maybe keys typed since. */
  onLanded: () => void
  /** The last version's text is out of sight. */
  onWrite: () => void
  text: Text
  value: string
  version: string | undefined
  /** `value` is not read yet. It is written once it is. */
  waiting?: boolean
}

type Text = Pick<ObservableState<string>, 'value'>

/** Writes another version's text into the native field once the last one's is out of sight, and an emptied one at once. */
export function useVersion({ onLanded, onWrite, text, value, version, waiting }: Swap) {
  const [held, setHeld] = useState(version)
  const holds = useRef(version)
  const waits = useRef(false)
  const [emptied, setEmptied] = useState(0)
  /** The last write. An older one, or one of a field that is gone, does not land. */
  const writes = useRef({ last: 0 })
  const hidden = held != null && version != null && held !== version
  const land = useEffectEvent(() => {
    waits.current = false
    holds.current = version
    setHeld(version)
    onLanded()
  })
  const write = useEffectEvent(() => {
    onWrite()
    const own = ++writes.current.last
    scheduleOnUI(put, text, value, () => own === writes.current.last && land())
  })
  const delay = useEffectEvent(() => (hidden ? OUT : 0))
  // With the commit: a report that came before this ran would count for the version just chosen.
  useLayoutEffect(() => {
    if (waiting) {
      waits.current = true
      return
    }
    const was = holds.current
    if (was === version && !waits.current) return
    // A version that comes or goes belongs to the text that is there, unless a write was still to come.
    if (!waits.current && (was == null || version == null)) return land()
    waits.current = true
    const count = writes.current
    count.last++
    const going = setTimeout(write, delay())
    return () => {
      clearTimeout(going)
      count.last++
    }
  }, [version, waiting])
  useLayoutEffect(() => {
    if (emptied > 0 && emptied === writes.current.last) land()
  }, [emptied])
  /** Empties the native field. Until that lands it still tells of the old text. */
  const empty = () => {
    waits.current = true
    const own = ++writes.current.last
    scheduleOnUI(put, text, '', () => setEmptied(own))
  }
  /** Whether the native field still tells of the last text. */
  const isLate = () => waits.current || (holds.current != null && holds.current !== version)
  return { duration: hidden ? OUT : IN, empty, hidden, isLate }
}

/** On the UI thread the write is immediate: with `landed` the field holds the text, or keys typed since. */
function put(text: Text, value: string, landed: () => void) {
  'worklet'
  try {
    text.value = value
  } catch {
    // The field is gone: its text throws once it is released.
    return
  }
  scheduleOnRN(landed)
}
