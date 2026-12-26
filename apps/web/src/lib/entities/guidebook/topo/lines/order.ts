/** A block's topos with the listed ones first, the rest in their stored order: the device and the server both. */
export function listedFirst(own: readonly number[], orderedIds: readonly number[]) {
  const listed = new Set(own)
  const wanted = orderedIds.filter((id) => listed.has(id))
  const picked = new Set(wanted)
  return [...wanted, ...own.filter((id) => !picked.has(id))]
}
