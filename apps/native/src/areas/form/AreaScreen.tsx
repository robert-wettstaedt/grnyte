import { FormNotice } from '../../forms/row/FormNotice'
import { FormWaiting } from '../../forms/row/FormWaiting'
import { m } from '../../paraglide/messages'
import { useAreaForm } from './AreaContext'
import { AreaForm } from './AreaForm'

/** The first page of the form, or why there is none. */
export function AreaScreen() {
  const { cancel, state } = useAreaForm()
  const bar = { onCancel: cancel, title: m.areas_editArea() }
  if (state === 'waiting') return <FormWaiting {...bar} />
  if (state === 'missing')
    return <FormNotice {...bar} description={m.error_gone_body()} heading={m.areas_notFound()} icon="map-pin-x" />
  if (state === 'denied')
    return (
      <FormNotice {...bar} description={m.form_noEditPermission()} heading={m.form_noPermissionTitle()} icon="lock" />
    )
  return <AreaForm />
}
