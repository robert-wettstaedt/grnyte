import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { dropZeroStorage } from './zeroStorage'

type Fake = { onblocked?: () => void; onsuccess?: () => void; result?: unknown }

/** Just enough IndexedDB for the step: databases by name, Zero's registry record under `chunks`/`dbs`. */
function fakeIndexedDb(databases: Map<string, null | Record<string, unknown>>, blocked = new Set<string>()) {
  const later = (fn: () => void) => void setTimeout(fn)
  return {
    deleteDatabase(name: string) {
      const request: Fake = {}
      later(() => {
        if (blocked.has(name)) return request.onblocked?.()
        databases.delete(name)
        request.onsuccess?.()
      })
      return request
    },
    open(name: string) {
      const request: Fake = {}
      later(() => {
        if (!databases.has(name)) databases.set(name, null)
        const record = databases.get(name)
        request.result = {
          close() {},
          objectStoreNames: { contains: (store: string) => store === 'chunks' && record != null },
          transaction: () => ({
            objectStore: () => ({
              get(key: string) {
                const get: Fake = {}
                later(() => {
                  get.result = key === 'dbs' ? record : undefined
                  get.onsuccess?.()
                })
                return get
              },
            }),
          }),
        }
        request.onsuccess?.()
      })
      return request
    },
  }
}

const zeroDevice = () =>
  new Map<string, null | Record<string, unknown>>([
    ['grnyte-a.sqlite', null],
    ['rep:a:7', null],
    ['rep:b:7', null],
    ['replicache-dbs-v0', { 'rep:a:7': { name: 'rep:a:7' }, 'rep:b:7': { name: 'rep:b:7' } }],
  ])

describe('dropZeroStorage', () => {
  beforeEach(() => localStorage.clear())
  afterEach(() => vi.unstubAllGlobals())

  it("deletes every database Zero registered and the registry, leaving PowerSync's", async () => {
    const databases = zeroDevice()
    vi.stubGlobal('indexedDB', fakeIndexedDb(databases))

    expect(await dropZeroStorage()).toBe('done')

    expect([...databases.keys()]).toEqual(['grnyte-a.sqlite'])
    expect(localStorage.getItem('zeroStorageDropped')).not.toBeNull()
  })

  it('leaves the marker unset when another tab blocks a delete, so the next start retries', async () => {
    vi.stubGlobal('indexedDB', fakeIndexedDb(zeroDevice(), new Set(['rep:b:7'])))

    expect(await dropZeroStorage()).toBe('blocked')

    expect(localStorage.getItem('zeroStorageDropped')).toBeNull()
  })

  it('does nothing once the marker is set', async () => {
    const databases = zeroDevice()
    vi.stubGlobal('indexedDB', fakeIndexedDb(databases))
    localStorage.setItem('zeroStorageDropped', '1')

    expect(await dropZeroStorage()).toBe('done')

    expect(databases.size).toBe(4)
  })

  it('deletes again for a sign-out though the marker is set', async () => {
    const databases = zeroDevice()
    vi.stubGlobal('indexedDB', fakeIndexedDb(databases))
    localStorage.setItem('zeroStorageDropped', '1')

    expect(await dropZeroStorage({ always: true })).toBe('done')

    expect([...databases.keys()]).toEqual(['grnyte-a.sqlite'])
  })
})
