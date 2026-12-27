import { describe, expect, it, vi } from 'vitest'
import { nameApp, sizeCache, userAgent } from './policy'

describe('userAgent', () => {
  it('names grnyte and the app version, and no browser', () => {
    expect(userAgent('1.4.2')).toMatch(/^grnyte\/1\.4\.2 /)
    expect(userAgent('1.4.2')).not.toMatch(/Mozilla|AppleWebKit|Chrome|Safari|okhttp|CFNetwork/i)
  })
})

describe('nameApp', () => {
  it('sets the User-Agent for every host', () => {
    const addHeader = vi.fn()
    nameApp({ addHeader }, '1.4.2')
    expect(addHeader).toHaveBeenCalledExactlyOnceWith({
      id: 'user-agent',
      name: 'User-Agent',
      value: userAgent('1.4.2'),
    })
  })
})

const turn = () => new Promise((resolve) => setTimeout(resolve))

describe('sizeCache', () => {
  it('sets a 200 MB cache at once, and not again when a map loads', async () => {
    const setMaximumAmbientCacheSize = vi.fn(() => Promise.resolve())
    const retry = sizeCache({ setMaximumAmbientCacheSize })
    expect(setMaximumAmbientCacheSize).toHaveBeenCalledExactlyOnceWith(200 * 1024 * 1024)
    retry()
    await turn()
    expect(setMaximumAmbientCacheSize).toHaveBeenCalledOnce()
  })

  it('sets it again when a map loads, if the first call was refused', async () => {
    const setMaximumAmbientCacheSize = vi.fn(() => Promise.resolve())
    setMaximumAmbientCacheSize.mockRejectedValueOnce(new Error('not started'))
    const retry = sizeCache({ setMaximumAmbientCacheSize })
    retry()
    await turn()
    retry()
    await turn()
    expect(setMaximumAmbientCacheSize.mock.calls).toEqual([[200 * 1024 * 1024], [200 * 1024 * 1024]])
  })

  it('is done with the retry only once that has answered', async () => {
    let answer = () => {}
    const setMaximumAmbientCacheSize = vi.fn(() => new Promise<void>((resolve) => (answer = resolve)))
    setMaximumAmbientCacheSize.mockRejectedValueOnce(new Error('not started'))
    const done = vi.fn()
    void sizeCache({ setMaximumAmbientCacheSize })().then(done)
    await turn()
    expect(done).not.toHaveBeenCalled()
    answer()
    await turn()
    expect(done).toHaveBeenCalledOnce()
  })

  it('keeps the map working when the cache size cannot be set', async () => {
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    sizeCache({ setMaximumAmbientCacheSize: () => Promise.reject(new Error('no database')) })()
    // Node reports an unhandled rejection after the microtasks of the turn that made it.
    await turn()
    process.off('unhandledRejection', unhandled)
    expect(unhandled).not.toHaveBeenCalled()
  })
})
