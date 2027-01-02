import { roleLabelFor } from '$lib/entities/membership/rolePermission/model/mapper'
import type { MessageOptions } from '$lib/ui/i18n/message'
import {
  notificationView as sharedView,
  type NotificationView,
  type NotificationSubject as SharedSubject,
} from '@grnyte/shared/entities/feed/notification/caption'
import type { NotificationSourceType } from '../model/dto'

export { isReportNotice } from '@grnyte/shared/entities/feed/notification/caption'

/** The web's source type comes from the database enum, so a value the shared rule lacks fails to compile here. */
export type NotificationSubject = Omit<SharedSubject, 'sourceType'> & { sourceType: NotificationSourceType }

/** The shared rule with the web's role label. `options` carries the recipient's locale for the push cron: the label
 *  is resolved here, where the caller's own `resolveMessage(..., { locale })` cannot reach. */
export const notificationView = (notification: NotificationSubject, options?: MessageOptions): NotificationView =>
  sharedView(notification, (stored) => roleLabelFor(stored, options))
