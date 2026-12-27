import { FormNotice } from '../../forms/row/FormNotice'
import { FormWaiting } from '../../forms/row/FormWaiting'
import { m } from '../../paraglide/messages'
import { useAscentForm } from './AscentContext'
import { AscentForm } from './AscentForm'

/** The first page of the form, once its route is known. */
export function AscentScreen() {
  const { cancel, route } = useAscentForm()
  const title = m.ascents_form_newTitle()
  if (route === undefined) return <FormWaiting onCancel={cancel} title={title} />
  if (route != null) return <AscentForm route={route} />
  return (
    <FormNotice
      description={m.error_gone_body()}
      heading={m.routes_notFound()}
      icon="map-pin-x"
      onCancel={cancel}
      title={title}
    />
  )
}
