import { expect, test } from 'vitest'
import type { InboxItem } from '../data/row'
import { sentenceLeads } from './leads'

const source = (more: Partial<InboxItem['source']>): InboxItem['source'] => ({
  commentId: undefined,
  decisionId: undefined,
  eventId: undefined,
  fileId: undefined,
  regionId: 1,
  sourceType: 'comment',
  ...more,
})

test('a sentence leads where the PWA leads, or says that the page is missing', () => {
  expect(sentenceLeads(source({ eventId: 7 }))).toEqual({ gap: 'event-page' })
  expect(sentenceLeads(source({ decisionId: 3, eventId: 7, sourceType: 'content_removed' }))).toEqual({ gap: 'notice' })
  expect(sentenceLeads(source({ eventId: 7, sourceType: 'content_reported' }))).toEqual({ gap: 'moderation' })
  expect(sentenceLeads(source({ sourceType: 'role_changed' }))).toBeUndefined()
})

test('a ready video opens, and nothing once it is gone', () => {
  expect(sentenceLeads(source({ eventId: 7, fileId: 'v', sourceType: 'video_ready' }))).toEqual({ file: 'v' })
  expect(sentenceLeads(source({ eventId: 7, sourceType: 'video_ready' }))).toBeUndefined()
})
