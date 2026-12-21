/** Where each account's count of queued writes is mirrored, readable where its database is not open. */
export const queuedKey = (account: string) => `grnyte-queued-${account}`

/** Queued writes of every account on this device, as last mirrored: a sign-out deletes every account's file. */
export function queuedOnDevice(storage: Pick<Storage, 'getItem' | 'key' | 'length'>): number {
  let count = 0
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i)
    if (key?.startsWith(queuedKey(''))) count += Number(storage.getItem(key)) || 0
  }
  return count
}
