import { render } from '@testing-library/svelte'
import { expect, it } from 'vitest'
import RelativeTime from './RelativeTime.svelte'

const timeOf = (container: HTMLElement) => container.querySelector('time')

it('carries the exact moment for hover and machines beside the relative label', () => {
  const time = timeOf(render(RelativeTime, { at: Date.UTC(2026, 11, 7, 14, 32) }).container)

  expect(time?.getAttribute('datetime')).toBe('2026-12-07T14:32:00.000Z')
  expect(time?.getAttribute('title')?.replace(/\s/g, ' ')).toBe('Dec 7, 2026, 2:32 PM')
  expect(time?.textContent?.trim()).not.toBe('')
})

it('names a date-only value by its calendar date, with no time of day', () => {
  const time = timeOf(render(RelativeTime, { at: Date.UTC(2026, 5, 27), day: true }).container)

  expect(time?.getAttribute('datetime')).toBe('2026-06-27')
  expect(time?.getAttribute('title')).toBe('Jun 27, 2026')
})

it('labels a moment by its age and a date-only value by its calendar day', () => {
  const moment = timeOf(render(RelativeTime, { at: Date.now() - 3 * 3_600_000 }).container)
  const today = new Date()
  const day = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())
  const dated = timeOf(render(RelativeTime, { at: day, day: true }).container)

  expect(moment?.textContent?.trim()).toBe('3 hours ago')
  expect(dated?.textContent?.trim()).toBe('today')
})
