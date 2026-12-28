import { expect, it } from 'vitest'
import { climbersLoading } from './climbersLoading'

it('waits for the ascents, the reader’s scale and the grades of what is there', () => {
  expect(climbersLoading('rows', 'V', [1])).toBe(false)
  expect(climbersLoading('loading', 'V', [1])).toBe(true)
  expect(climbersLoading('rows', undefined, [1])).toBe(true)
  expect(climbersLoading('rows', 'V', [])).toBe(true)
})

it('does not wait for grades to say why there is nothing', () => {
  for (const state of ['empty', 'failed', 'notDownloaded'] as const)
    expect(climbersLoading(state, 'FB', [])).toBe(false)
})
