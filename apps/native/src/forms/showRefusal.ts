import { m } from '../paraglide/messages'
import { notify } from '../ui/confirm/confirm'

/** Why an action failed, where no field can say it. */
export const showRefusal = (text: string) => void notify({ action: m.common_ok(), title: text })
