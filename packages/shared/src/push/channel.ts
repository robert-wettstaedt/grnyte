import { sourceTraits, type NotificationSourceType } from '#push/sourceType'

/** An Android notification channel. People mute each one in the system settings, so an id never changes. */
export type PushChannel = 'admin' | 'comments' | 'digest' | 'directed' | 'reactions' | 'uploads-sync'

type PushSource = 'admin' | 'digest' | 'test' | 'uploads' | NotificationSourceType

export const channelFor = (source: PushSource): PushChannel => {
  switch (source) {
    case 'admin':
    case 'digest':
      return source
    // The test push carries the digest's tag, so it lands where a digest would.
    case 'test':
      return 'digest'
    case 'uploads':
      return 'uploads-sync'
    default:
      return sourceTraits(source).push
  }
}
