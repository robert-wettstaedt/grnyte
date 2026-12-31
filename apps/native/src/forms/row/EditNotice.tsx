import { m } from '../../paraglide/messages'
import { FormNotice } from './FormNotice'
import type { EditState } from './useEditable'

interface Props {
  /** Why the row may not be edited, where it is not for want of edit access. */
  denied?: string
  /** What it says of a row that is gone. */
  missing: string
  onCancel: () => void
  state: Exclude<EditState, 'ready' | 'waiting'>
  title: string
}

/** In place of a form whose row is gone or may not be edited. A missing row waits in the form itself. */
export function EditNotice({ denied = m.form_noEditPermission(), missing, state, ...bar }: Props) {
  if (state === 'missing')
    return <FormNotice {...bar} description={m.error_gone_body()} heading={missing} icon="map-pin-x" />
  return <FormNotice {...bar} description={denied} heading={m.form_noPermissionTitle()} icon="lock" />
}
