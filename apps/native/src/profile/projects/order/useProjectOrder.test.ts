import { expect, it, vi } from 'vitest'
import { orderStore } from './useProjectOrder'

it('starts with the latest first, and tells every listener of another order once', () => {
  const store = orderStore()
  const first = vi.fn()
  const second = vi.fn()
  store.subscribe(first)
  const leave = store.subscribe(second)
  expect(store.get()).toBe('recent')

  store.set('sessions')
  expect(store.get()).toBe('sessions')
  expect(first).toHaveBeenCalledTimes(1)
  expect(second).toHaveBeenCalledTimes(1)

  store.set('sessions')
  leave()
  store.set('recent')
  expect(first).toHaveBeenCalledTimes(2)
  expect(second).toHaveBeenCalledTimes(1)
})
