import { blockName } from '$lib/entities/guidebook/block/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import type { Subject } from '../queue/queue'

/** The subject as its notice shows it: the queue hands over the stored name, and an empty one is worded here. */
export const namedSubject = (subject: Subject): Subject => ({
  ...subject,
  name: subject.order == null ? toDisplayName(subject.name) : blockName(subject.name, subject.order),
})
