import { expect, it } from 'vitest'
import { inboxState } from './state'

const ANSWERED = { answered: true, failed: false }
const WAITING = { answered: false, failed: false }

it('shows the stored rows, and says while newer ones may be on their way', () => {
  expect(inboxState(ANSWERED, 'arriving', 2)).toBe('arriving')
  expect(inboxState(WAITING, 'arriving', 2)).toBe('arriving')
  expect(inboxState(ANSWERED, 'answered', 2)).toBe('answered')
})

it('shows the stored rows offline as all there is', () => {
  expect(inboxState(ANSWERED, 'unanswered', 2)).toBe('answered')
})

it('is empty only once everything has arrived and was read since', () => {
  expect(inboxState(ANSWERED, 'answered', 0)).toBe('empty')
  expect(inboxState(ANSWERED, 'arriving', 0)).toBe('loading')
  expect(inboxState(WAITING, 'answered', 0)).toBe('loading')
  expect(inboxState(ANSWERED, 'unanswered', 0)).toBe('notDownloaded')
  expect(inboxState({ answered: false, failed: true }, 'arriving', 0)).toBe('failed')
})
