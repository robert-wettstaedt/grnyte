import { useEffect, useState } from 'react'
import { IN, OUT } from './durations'

/** A text that JavaScript owns: with another `version` the last one stays until it is out of sight. */
export function useFade(text: string, version: string | undefined) {
  const [shown, setShown] = useState({ text, version })
  const hidden = shown.version != null && version != null && shown.version !== version
  if (!hidden && (shown.text !== text || shown.version !== version)) setShown({ text, version })
  useEffect(() => {
    if (!hidden) return
    const going = setTimeout(() => setShown({ text, version }), OUT)
    return () => clearTimeout(going)
  }, [hidden, text, version])
  return { duration: hidden ? OUT : IN, hidden, text: hidden ? shown.text : text }
}
