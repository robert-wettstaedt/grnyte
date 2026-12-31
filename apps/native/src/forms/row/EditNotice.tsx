import type { ReactNode } from 'react'
import { m } from '../../paraglide/messages'
import { FormNotice } from './FormNotice'
import { FormWaiting } from './FormWaiting'
import type { EditState } from './useEditable'

interface Props {
  /** The real field tree shown while waiting. */
  children?: ReactNode
  /** Why the row may not be edited, where it is not for want of edit access. */
  denied?: string
  /** What it says of a row that is gone. */
  missing: string
  onCancel: () => void
  state: Exclude<EditState, 'ready'>
  title: string
}

/** In place of a form whose row is not there yet, is gone, or may not be edited. */
export function EditNotice({ children, denied = m.form_noEditPermission(), missing, state, ...bar }: Props) {
  if (state === 'waiting') return <FormWaiting {...bar}>{children}</FormWaiting>
  if (state === 'missing')
    return <FormNotice {...bar} description={m.error_gone_body()} heading={missing} icon="map-pin-x" />
  return <FormNotice {...bar} description={denied} heading={m.form_noPermissionTitle()} icon="lock" />
}
