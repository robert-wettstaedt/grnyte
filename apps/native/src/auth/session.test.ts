import { describe, expect, it } from 'vitest'
import { memoryStore } from './memory.harness'
import { sessionStore, STORAGE_KEY } from './session'

const memory = () => {
  const held = new Map<string, string>()
  return { held, store: memoryStore(held) }
}
// A different byte every call, so two encryptions never share a counter.
const randomBytes = () => {
  let next = 0
  return (length: number) => Uint8Array.from({ length }, () => (next += 7) % 256)
}
const open = () => {
  const [keys, values] = [memory(), memory()]
  return { keys, store: sessionStore({ keys: keys.store, randomBytes: randomBytes(), values: values.store }), values }
}
const SESSION = JSON.stringify({ access_token: 'secret-token', user: { id: 'a' } })

describe('sessionStore', () => {
  it('returns what was stored', async () => {
    const { store } = open()
    await store.setItem(STORAGE_KEY, SESSION)

    expect(await store.getItem(STORAGE_KEY)).toBe(SESSION)
  })

  it('returns a session whose text holds characters outside the basic plane', async () => {
    const { store } = open()
    const value = JSON.stringify({ user: { id: 'a', user_metadata: { name: 'Robin 🧗 Ünïcode' } } })
    await store.setItem(STORAGE_KEY, value)

    expect(await store.getItem(STORAGE_KEY)).toBe(value)
  })

  it('keeps no plaintext in the value store and the key only in the key store', async () => {
    const { keys, store, values } = open()
    await store.setItem(STORAGE_KEY, SESSION)

    const written = [...values.held.values()].join()
    expect(written).not.toContain('secret-token')
    expect(written).not.toContain([...keys.held.values()][0])
    expect(keys.held.size).toBe(1)
  })

  it('encrypts the same value differently each time', async () => {
    const { store, values } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    const first = values.held.get(STORAGE_KEY)
    await store.setItem(STORAGE_KEY, SESSION)

    expect(values.held.get(STORAGE_KEY)).not.toBe(first)
    expect(await store.getItem(STORAGE_KEY)).toBe(SESSION)
  })

  it('answers nothing when nothing is stored', async () => {
    expect(await open().store.getItem(STORAGE_KEY)).toBeNull()
  })

  it('answers nothing when the key is gone: that session cannot be recovered', async () => {
    const { keys, store } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    keys.held.clear()

    expect(await store.getItem(STORAGE_KEY)).toBeNull()
  })

  it('answers nothing when the key does not open the value', async () => {
    const { keys, store } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    for (const [name] of keys.held) keys.held.set(name, 'ab'.repeat(32))

    expect(await store.getItem(STORAGE_KEY)).toBeNull()
  })

  it('removes the key even when a value cannot be removed', async () => {
    const { keys, store, values } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    values.store.removeItem = () => Promise.reject(new Error('busy'))

    await store.clear().catch(() => undefined)

    expect(keys.held.size).toBe(0)
  })

  it('throws when the key store cannot be read, so nothing is taken for missing', async () => {
    const { keys, store } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    keys.store.getItem = () => Promise.reject(new Error('locked'))

    await expect(store.getItem(STORAGE_KEY)).rejects.toThrow('locked')
  })

  it('clears both stores', async () => {
    const { keys, store, values } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    await store.clear()

    expect(keys.held.size).toBe(0)
    expect(values.held.size).toBe(0)
  })

  it('removes a value on request', async () => {
    const { store } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    await store.removeItem(STORAGE_KEY)

    expect(await store.getItem(STORAGE_KEY)).toBeNull()
  })

  it('reads a value it did not write as nothing', async () => {
    const { store, values } = open()
    await store.setItem(STORAGE_KEY, SESSION)
    values.held.set(STORAGE_KEY, 'not-ours')

    expect(await store.getItem(STORAGE_KEY)).toBeNull()
  })
})
