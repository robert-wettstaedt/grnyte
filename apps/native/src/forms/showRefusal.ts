import { m } from '../paraglide/messages'
import { notify } from '../ui/confirm/confirm'

/** Why an action failed. `field` names the one to blame, if any. */
export const showRefusal = (text: string, field?: string) =>
  void notify({ action: m.common_ok(), ...(field == null ? { title: text } : { message: text, title: field }) })
