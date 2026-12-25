import { useEffect, useState } from 'react'
import { FormBar } from '../../forms/actions/FormBar'
import { FormBody } from '../../forms/FormBody'
import { m } from '../../paraglide/messages'
import { useAscentForm } from './AscentContext'
import { AscentForm } from './AscentForm'
import { RouteNotFound } from './RouteNotFound'

/** The first page of the form, once its route is known. */
export function AscentScreen() {
  const { cancel, route } = useAscentForm()
  // A read from the device takes no time worth a word.
  const [note, setNote] = useState<string>()
  useEffect(() => {
    const timer = setTimeout(() => setNote(m.common_syncing()), 500)
    return () => clearTimeout(timer)
  }, [])
  if (route != null) return <AscentForm route={route} />
  if (route === null) return <RouteNotFound onCancel={cancel} />
  return (
    <>
      <FormBody busy={false} subtitle={note} title={m.routes_logAscent()}>
        {null}
      </FormBody>
      <FormBar onCancel={cancel} title={m.routes_logAscent()} />
    </>
  )
}
