import type { Target } from '../../pages/target'
import type { InboxItem } from '../data/row'

/** A file leads to the viewer. */
export type Lead = Target | { file: string }

/** Where the sentence leads, in the order of the PWA's row. Nothing for one that is only said, such as a new role. */
export function sentenceLeads({ decisionId, eventId, fileId, sourceType }: InboxItem['source']): Lead | undefined {
  if (decisionId != null) return { gap: 'notice' }
  if (sourceType === 'content_reported') return { gap: 'moderation' }
  if (sourceType === 'video_ready') return fileId == null ? undefined : { file: fileId }
  return eventId == null ? undefined : { gap: 'event-page' }
}
