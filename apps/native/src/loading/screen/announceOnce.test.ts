import { expect, test, vi } from 'vitest'
import { announceOnce } from './announceOnce'

test('three placeholders becoming visible announce once', () => {
  const announce = vi.fn()
  const shown = announceOnce(announce)
  shown()
  shown()
  shown()
  expect(announce).toHaveBeenCalledTimes(1)
})

test('no visible placeholder announces nothing', () => {
  const announce = vi.fn()
  announceOnce(announce)
  expect(announce).not.toHaveBeenCalled()
})
