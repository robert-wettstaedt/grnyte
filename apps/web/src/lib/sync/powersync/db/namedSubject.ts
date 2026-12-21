import { blockName } from '$lib/entities/guidebook/block/model/mapper'
import { toDisplayName, type DisplayName } from '$lib/entities/ref/displayName'
import type { Refusal, Subject } from '@grnyte/shared/queue/queue'

/** A refusal as its notice shows it: the stored name, which may be empty, is worded. */
export type ShownRefusal = Omit<Refusal, 'subject'> & { subject?: ShownSubject }
export type ShownSubject = Omit<Subject, 'name' | 'order'> & { name: DisplayName }

export const namedSubject = ({ name, order, ...subject }: Subject): ShownSubject => ({
  ...subject,
  name: order == null ? toDisplayName(name) : blockName(name, order),
})
