import { expect, test, vi } from 'vitest'
import { KEPT, load } from './pictures'

const ready = async () => 'picture'

test('a kept picture is there at once and is not taken again', async () => {
  const show = vi.fn()
  load('a', ready, show)
  expect(show).not.toHaveBeenCalled()
  await vi.waitFor(() => expect(show).toHaveBeenCalledExactlyOnceWith('picture', true))
  const take = vi.fn(ready)
  load('a', take, show)
  expect(show).toHaveBeenLastCalledWith('picture', false)
  expect(take).not.toHaveBeenCalled()
})

test('one that failed or never came is asked for again', async () => {
  const show = vi.fn()
  load('b', () => new Promise(() => undefined), show)
  load('b', () => Promise.reject(new Error('no network')), show)
  await Promise.resolve()
  load('b', ready, show)
  await vi.waitFor(() => expect(show).toHaveBeenCalledExactlyOnceWith('picture', true))
})

test('the oldest goes when there are too many', async () => {
  for (let i = 0; i <= KEPT; i++) await new Promise<void>((done) => load(`many ${i}`, ready, () => done()))
  const take = vi.fn(ready)
  load(`many ${KEPT}`, take, vi.fn())
  load('many 1', take, vi.fn())
  expect(take).not.toHaveBeenCalled()
  load('many 0', take, vi.fn())
  expect(take).toHaveBeenCalledOnce()
})
