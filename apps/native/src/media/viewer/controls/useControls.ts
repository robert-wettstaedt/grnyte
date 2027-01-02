import { useEffect, useState } from 'react'
import { createControls } from './controls'
import { useScreenReader } from './useScreenReader'

/** The viewer's controls rule, and whether they show now. They stay while a screen reader is on. */
export function useControls() {
  const [shown, setShown] = useState(true)
  const [controls] = useState(() => createControls(setShown))
  const reader = useScreenReader()
  useEffect(() => controls.setKeep(reader), [controls, reader])
  useEffect(() => controls.destroy, [controls])
  return { controls, shown }
}
