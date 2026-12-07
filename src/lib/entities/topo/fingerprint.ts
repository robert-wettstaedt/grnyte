import { fingerprint } from '$lib/forms/fingerprint'

/** The lines a topo editor loaded, so a Save proves what it replaces. Route ids alone, because
 *  `erased()` deletes on route membership: hashing paths would refuse a save after a mere nudge. */
export function topoLinesFingerprint(routeFks: number[]): string {
  const sorted = [...new Set(routeFks)].sort((a, b) => a - b)

  return `${sorted.length}-${fingerprint(JSON.stringify(sorted))}`
}

/** The lines a topo editor loaded, by route id, stored `path` text and top type: unlike `known`, a line someone
 *  else redrew no longer matches. */
export function topoLinesWasFingerprint(lines: { path: string; routeFk: number; topType: string }[]): string {
  const sorted = lines.map((line) => [line.routeFk, line.path, line.topType] as const).sort((a, b) => a[0] - b[0])

  return `${sorted.length}-${fingerprint(JSON.stringify(sorted))}`
}
