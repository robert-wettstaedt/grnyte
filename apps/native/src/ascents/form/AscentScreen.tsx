import { useEffect, useState } from 'react'
import { FormScreen } from '../../forms/FormScreen'
import { m } from '../../paraglide/messages'
import { useAscentForm } from './AscentContext'
import { AscentForm } from './AscentForm'
import { RouteNotFound } from './RouteNotFound'

/** The first page of the form, once its route is known. */
export function AscentScreen() {
  const { cancel, route } = useAscentForm()
  // A read from the device takes no time worth a word. Not left out: iOS draws a form with nothing in it white.
  const [note, setNote] = useState('')
  useEffect(() => {
    const timer = setTimeout(() => setNote(m.common_syncing()), 500)
    return () => clearTimeout(timer)
  }, [])
  if (route != null) return <AscentForm route={route} />
  if (route === null) return <RouteNotFound onCancel={cancel} />
  return (
    <FormScreen onCancel={cancel} subtitle={note} title={m.ascents_form_newTitle()}>
      {null}
    </FormScreen>
  )
}
