import aes from 'aes-js'

/** The async storage shape the auth client takes. */
export interface KeyValueStore {
  getItem(key: string): Promise<null | string>
  removeItem(key: string): Promise<void>
  setItem(key: string, value: string): Promise<void>
}

/** The name the auth client stores the session under; its code verifier and user sit beside it. */
export const STORAGE_KEY = 'grnyte.auth'
const VALUE_NAMES = [STORAGE_KEY, `${STORAGE_KEY}-code-verifier`, `${STORAGE_KEY}-user`]
const KEY_NAME = 'grnyte.auth.key'

/**
 * The session AES-encrypted in `values`, its key in `keys` (the device's secure store, too small for a session).
 * One key per install: a new key per write could leave a value its key no longer opens.
 */
export function sessionStore({
  keys,
  randomBytes,
  values,
}: {
  keys: KeyValueStore
  randomBytes: (length: number) => Uint8Array
  values: KeyValueStore
}): KeyValueStore & { clear(): Promise<void> } {
  const key = async (create: boolean) => {
    const stored = await keys.getItem(KEY_NAME)
    if (stored != null || !create) return stored == null ? null : aes.utils.hex.toBytes(stored)
    const made = randomBytes(32)
    await keys.setItem(KEY_NAME, aes.utils.hex.fromBytes(made))
    return made
  }
  return {
    clear: async () => {
      await Promise.all(VALUE_NAMES.map((name) => values.removeItem(name)))
      await keys.removeItem(KEY_NAME)
    },
    getItem: async (name) => {
      const [counter, encrypted] = (await values.getItem(name))?.split(':') ?? []
      if (counter == null || encrypted == null) return null
      // Throws while the key store is locked; a missing key means the value can never be read again.
      const held = await key(false)
      if (held == null) return null
      const cipher = new aes.ModeOfOperation.ctr(held, new aes.Counter(aes.utils.hex.toBytes(counter)))
      return decodeURIComponent(aes.utils.utf8.fromBytes(cipher.decrypt(aes.utils.hex.toBytes(encrypted))))
    },
    removeItem: (name) => values.removeItem(name),
    setItem: async (name, value) => {
      // A fresh counter per write: CTR under one key must never reuse one.
      const counter = randomBytes(16)
      const cipher = new aes.ModeOfOperation.ctr((await key(true))!, new aes.Counter(counter))
      // Percent-encoded first: the library's UTF-8 reader breaks on characters outside the basic plane.
      const encrypted = cipher.encrypt(aes.utils.utf8.toBytes(encodeURIComponent(value)))
      await values.setItem(name, `${aes.utils.hex.fromBytes(counter)}:${aes.utils.hex.fromBytes(encrypted)}`)
    },
  }
}
