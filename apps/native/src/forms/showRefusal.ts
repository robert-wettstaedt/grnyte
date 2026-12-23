import { m } from '../paraglide/messages'
import { notify } from '../ui/confirm/confirm'

/** Why an action failed, when no field is to blame. */
export const showRefusal = (text: string) => void notify({ action: m.common_ok(), title: text })
