import { fingerprint } from '$lib/components/forms/seed/fingerprint'

/** A topo line a route move or merge deletes, as both the device and the server can name it. */
export interface OffBlockLine {
  path: null | string
  route: string
  topoId: number
}

/** The lines a route move or merge would delete, across topos: a redrawn line refuses even at the same count. */
export function offBlockLinesFingerprint(lines: OffBlockLine[]): string {
  const sorted = lines
    .map((line) => [line.topoId, line.route, line.path] as const)
    .sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : String(a[2]) < String(b[2]) ? -1 : 1))

  return `${sorted.length}-${fingerprint(JSON.stringify(sorted))}`
}
