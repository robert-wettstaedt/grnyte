import { beforeEach, describe, expect, it, vi } from 'vitest'

const load = () => import('./lazyLoadFailure')

describe('lazyLoadRecovery', () => {
  beforeEach(() => {
    vi.resetModules()
  })

  it('does nothing while no lazy file failed', async () => {
    const { lazyLoadRecovery, noteTakeover } = await load()
    noteTakeover()

    expect(lazyLoadRecovery(true)).toBe('none')
  })

  it('does nothing while the worker that could not serve the file is still in charge', async () => {
    const { lazyLoadRecovery, noteLazyLoadFailure } = await load()
    noteLazyLoadFailure()

    expect(lazyLoadRecovery(true)).toBe('none')
  })

  it('reloads the error page once a worker took over, whichever came first', async () => {
    const first = await load()
    first.noteLazyLoadFailure()
    first.noteTakeover()
    expect(first.lazyLoadRecovery(true)).toBe('reload')

    vi.resetModules()
    const second = await load()
    second.noteTakeover()
    second.noteLazyLoadFailure()
    expect(second.lazyLoadRecovery(true)).toBe('reload')
  })

  it('leaves a page that still shows content alone until its next navigation', async () => {
    const { lazyLoadRecovery, noteLazyLoadFailure, noteTakeover } = await load()
    noteLazyLoadFailure()
    noteTakeover()

    expect(lazyLoadRecovery(false)).toBe('full-load-next')
  })
})

describe('retryWorkerInstall', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.unstubAllGlobals()
  })

  it('asks again after a check that failed, but not while one is running', async () => {
    const update = vi.fn().mockRejectedValue(new Error('offline'))
    vi.stubGlobal('navigator', { serviceWorker: { getRegistration: () => Promise.resolve({ update }) } })
    const { retryWorkerInstall } = await load()

    retryWorkerInstall()
    retryWorkerInstall()
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(1))
    await new Promise((resolve) => setTimeout(resolve))

    retryWorkerInstall()
    await vi.waitFor(() => expect(update).toHaveBeenCalledTimes(2))
  })
})
