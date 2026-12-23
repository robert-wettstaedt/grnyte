import { beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmed } from '../../feedback/haptics'
import { createConfirmer } from './request'

vi.mock('../../feedback/haptics', () => ({ confirmed: vi.fn() }))

const DELETE = { action: 'Delete', title: 'Delete route?' }
const LEAVE = { action: 'Discard', title: 'Discard changes?' }

let confirmer: ReturnType<typeof createConfirmer>
let leave: () => void
beforeEach(() => {
  vi.mocked(confirmed).mockClear()
  confirmer = createConfirmer()
  leave = confirmer.subscribe(() => {})
})

describe('the open question', () => {
  it('is shown until it is answered, and answers the one who asked', async () => {
    const answer = confirmer.ask(DELETE)
    const open = confirmer.open()
    expect(open?.request).toBe(DELETE)
    open?.answer('action')
    expect(confirmer.open()).toBeUndefined()
    await expect(answer).resolves.toBe('action')
  })

  it('tells its readers when it opens and when it closes', () => {
    const reader = vi.fn()
    const stop = confirmer.subscribe(reader)
    void confirmer.ask(DELETE)
    expect(reader).toHaveBeenCalledTimes(1)
    confirmer.open()?.answer(undefined)
    expect(reader).toHaveBeenCalledTimes(2)
    stop()
    void confirmer.ask(DELETE)
    expect(reader).toHaveBeenCalledTimes(2)
  })

  it('gives way to a newer one, and a late press on it changes nothing', async () => {
    const first = confirmer.ask(DELETE)
    const late = confirmer.open()
    const second = confirmer.ask(LEAVE)
    await expect(first).resolves.toBeUndefined()
    late?.answer('action')
    expect(confirmer.open()?.request).toBe(LEAVE)
    confirmer.open()?.answer('second')
    await expect(second).resolves.toBe('second')
  })

  it('takes the press that arrives right after the dialog says it closed', async () => {
    const answer = confirmer.ask(DELETE)
    const open = confirmer.open()
    open?.closed()
    open?.answer('action')
    await expect(answer).resolves.toBe('action')
  })

  it('is a Cancel when the dialog closed without a press', async () => {
    const answer = confirmer.ask(DELETE)
    confirmer.open()?.closed()
    await expect(answer).resolves.toBeUndefined()
    expect(confirmer.open()).toBeUndefined()
  })

  it('stays open while one of its readers is left', () => {
    void confirmer.ask(DELETE)
    confirmer.subscribe(() => {})()
    expect(confirmer.open()?.request).toBe(DELETE)
    confirmer.open()?.answer('action')
    expect(leave).not.toThrow()
  })

  it('is a Cancel with nobody to show it, and once its host goes', async () => {
    const answer = confirmer.ask(DELETE)
    const late = confirmer.open()
    leave()
    late?.answer('action')
    await expect(answer).resolves.toBeUndefined()
    await expect(confirmer.ask(DELETE)).resolves.toBeUndefined()
    expect(confirmer.open()).toBeUndefined()
  })
})

describe('the vibration', () => {
  const DESTROY = { ...DELETE, destructive: true }
  const second = { anchor: { current: null }, label: 'Only the route' }

  it.each([
    ['a destructive action', DESTROY, 'action', 1],
    ['a destructive second action', { ...DELETE, second: { ...second, destructive: true } }, 'second', 1],
    ['a plain action', { ...DELETE, second: { ...second, destructive: true } }, 'action', 0],
    ['a plain second action', { ...DESTROY, second }, 'second', 0],
    ['Cancel', DESTROY, undefined, 0],
  ] as const)('answers %s', (_, request, answer, times) => {
    void confirmer.ask(request)
    confirmer.open()?.answer(answer)
    expect(confirmed).toHaveBeenCalledTimes(times)
  })

  it('leaves out a press that no longer counts', () => {
    void confirmer.ask(DESTROY)
    const late = confirmer.open()
    void confirmer.ask(LEAVE)
    late?.answer('action')
    expect(confirmed).not.toHaveBeenCalled()
  })
})
