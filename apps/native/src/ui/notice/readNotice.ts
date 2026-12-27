import { m } from '../../paraglide/messages'
import type { ContentNoticeProps } from './props'

/** Why a list that is read from the device cannot show: the read failed, or the list never got here. */
export const readNotice = (state: 'failed' | 'notDownloaded', onRetry: () => void): ContentNoticeProps =>
  state === 'failed'
    ? {
        action: { label: m.common_retry(), onPress: onRetry },
        description: m.error_generic_body(),
        icon: 'alert-triangle',
        title: m.error_generic_title(),
      }
    : { description: m.error_notDownloaded_body(), icon: 'no-signal', title: m.error_notDownloaded_title() }
