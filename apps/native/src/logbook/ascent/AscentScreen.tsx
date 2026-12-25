import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { FormBar } from '../../forms/actions/FormBar'
import { FormBody } from '../../forms/FormBody'
import { useLeaveGuard } from '../../forms/useLeaveGuard'
import { m } from '../../paraglide/messages'
import { AscentForm } from './AscentForm'
import { useAscentRoute } from './useAscentRoute'

/** The page that logs an ascent, once its route is known. */
export function AscentScreen() {
  const route = useAscentRoute(useLocalSearchParams<{ id: string }>().id)
  const { cancel } = useLeaveGuard(false)
  // A read from the device takes no time worth a word.
  const [note, setNote] = useState<string>()
  useEffect(() => {
    const timer = setTimeout(() => setNote(m.common_syncing()), 500)
    return () => clearTimeout(timer)
  }, [])
  if (route != null) return <AscentForm route={route} />
  const title = route === null ? m.routes_notFound() : m.routes_logAscent()
  return (
    <>
      <FormBody busy={false} subtitle={route === null ? undefined : note} title={title}>
        {null}
      </FormBody>
      <FormBar onCancel={cancel} title={title} />
    </>
  )
}
