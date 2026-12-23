import en from '@grnyte/shared/messages/en'
import { notify } from '../ui/confirm/confirm'

/** Why an action failed, when no field is to blame. */
export const showRefusal = (text: string) => void notify({ action: en.common_ok, title: text })
