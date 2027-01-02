import type { Refusal } from '../../auth/api'
import { isMessage } from '../../auth/message'
import { codeOf, reason } from '../../sync/refusal'
import type { Unsaved } from '../../sync/write/direct'

/** What a form shows of a direct write that was not saved: at the field it names, or where no field can say it. */
export function refusalOf(written: Unsaved): Refusal {
  if (written.status === 'offline') return { code: 'error_offline_title' }
  const { field, message } = written
  // Only a message the app server wrote: the framework's own reads "Error: 429".
  if (message == null || !isMessage(codeOf(message))) return { code: 'error_server_title' }
  return { code: 'refused', field, message: reason(message) }
}
