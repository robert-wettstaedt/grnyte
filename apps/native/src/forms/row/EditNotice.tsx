import { m } from '../../paraglide/messages'
import { FormNotice } from './FormNotice'
import { FormWaiting } from './FormWaiting'
import type { EditState } from './useEditable'

interface Props {
  /** What it says of a row that is gone. */
  missing: string
  onCancel: () => void
  state: Exclude<EditState, 'ready'>
  title: string
}

/** In place of a form whose row is not there yet, is gone, or may not be edited. */
export function EditNotice({ missing, state, ...bar }: Props) {
  if (state === 'waiting') return <FormWaiting {...bar} />
  if (state === 'missing')
    return <FormNotice {...bar} description={m.error_gone_body()} heading={missing} icon="map-pin-x" />
  return (
    <FormNotice {...bar} description={m.form_noEditPermission()} heading={m.form_noPermissionTitle()} icon="lock" />
  )
}
