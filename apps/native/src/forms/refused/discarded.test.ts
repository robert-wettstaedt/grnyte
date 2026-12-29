import { afterEach, expect, it, vi } from 'vitest'
import { discarded } from './discarded'

afterEach(discarded.clear)

it('holds what was discarded until its Undo, and says so', () => {
  const changed = vi.fn()
  const stop = discarded.subscribe(changed)

  discarded.add('w1')
  discarded.add('w2')
  expect(discarded.ids()).toEqual(['w1', 'w2'])
  // The same list until it changes, or React would render without an end.
  expect(discarded.ids()).toBe(discarded.ids())

  discarded.remove('w1')
  expect(discarded.ids()).toEqual(['w2'])
  expect(changed).toHaveBeenCalledTimes(3)

  stop()
  discarded.clear()
  expect(discarded.ids()).toEqual([])
  expect(changed).toHaveBeenCalledTimes(3)
})
