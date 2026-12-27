import { useEffect, useState } from 'react'
import { m } from '../../paraglide/messages'
import { FormScreen } from '../FormScreen'

/** In place of a form while its row is read. */
export function FormWaiting({ onCancel, title }: { onCancel: () => void; title: string }) {
  // A read from the device takes no time worth a word. Not left out: iOS draws a form with nothing in it white.
  const [note, setNote] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setNote(m.common_syncing()), 500)
    return () => clearTimeout(timer)
  }, [])
  return (
    <FormScreen onCancel={onCancel} subtitle={note} title={title}>
      {null}
    </FormScreen>
  )
}
