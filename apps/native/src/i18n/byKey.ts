import type { MessageKey } from '@grnyte/shared/i18n/message/key'
import { m } from '../paraglide/messages'

const messages = m as unknown as Record<MessageKey, (params?: Record<string, unknown>) => string>

/** The text of a message whose key a shared rule picked, such as a feed entry's sentence. */
export const messageByKey = (key: MessageKey, params?: Record<string, unknown>): string => messages[key](params)
