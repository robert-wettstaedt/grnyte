import { m } from '../paraglide/messages'
import type { GAPS } from './gaps'
import { toaster } from './toast/toaster'

/** For an entry whose screen is not built yet. The name is only there to be checked against the list. */
export const notYet = (_name: (typeof GAPS)[number]) => toaster.create({ title: m.common_notBuiltYet(), type: 'info' })
