import { expect, it, vi } from 'vitest'
import { m } from '../../paraglide/messages'
import { TYPE_ORDER } from '../types'
import { noticeOf } from './notice'

const onRetry = vi.fn()
const onShowAll = vi.fn()
const of = (rest: Partial<Parameters<typeof noticeOf>[0]>) =>
  noticeOf({ filter: 'all', onRetry, onShowAll, others: false, state: 'empty', what: 'route', ...rest })

it('says nothing over rows or placeholders', () => {
  expect(of({ state: 'rows' })).toBeUndefined()
  expect(of({ state: 'loading' })).toBeUndefined()
})

it('names each type that nobody has, with a way back to all', () => {
  const notices = TYPE_ORDER.map((filter) => of({ filter, others: true }))
  expect(notices.map((notice) => notice?.title)).toEqual([
    'No flashes yet',
    'No redpoints yet',
    'No attempts yet',
    'No repeats yet',
  ])
  expect(notices.map((notice) => notice?.action?.onPress)).toEqual(TYPE_ORDER.map(() => onShowAll))
})

it('offers no way back on a route without any ascent, whatever type is chosen', () => {
  const none = of({ filter: 'flash' })
  expect(none).toEqual(of({}))
  expect(none?.title).toBe('No ascents yet')
  expect(none?.action).toBeUndefined()
})

it('offers to read again after a failure only', () => {
  expect(of({ state: 'failed' })?.action?.onPress).toBe(onRetry)
  expect(of({ state: 'notDownloaded' })?.action).toBeUndefined()
  expect(of({ state: 'notFound' })?.action).toBeUndefined()
})

it('names what is gone', () => {
  expect(of({ state: 'notFound' })?.title).toBe(m.routes_notFound())
  expect(of({ state: 'notFound', what: 'ascent' })?.title).toBe(m.ascents_notFound())
})
