import { expect, it } from 'vitest'
import { ascentsLoading } from './ascentsLoading'

it('waits for the ascents, the reader’s scale and the grades of what is there', () => {
  expect(ascentsLoading('rows', 'V', [1])).toBe(false)
  expect(ascentsLoading('loading', 'V', [1])).toBe(true)
  expect(ascentsLoading('rows', undefined, [1])).toBe(true)
  expect(ascentsLoading('rows', 'V', [])).toBe(true)
})

it('does not wait for grades to say why there is nothing', () => {
  for (const state of ['empty', 'failed', 'notDownloaded'] as const) expect(ascentsLoading(state, 'FB', [])).toBe(false)
})
