import { fingerprint } from '$lib/forms/fingerprint'

/** A route as a fingerprint keys it: its serial, or its uuid on a device that may hold it before it uploads. */
type RouteKey = number | string

// Serials numerically, as every stored fingerprint was hashed; uuids by their text.
const byKey = (a: RouteKey, b: RouteKey) =>
  typeof a === 'number' && typeof b === 'number' ? a - b : String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0

/** An editor's save, its routes by device serial. */
export interface EditorSave {
  lines: { path: string; routeFk: number; topType: 'top' | 'topout' }[]
  topoId: number
  touched?: number[]
  /** The lines the save replaces, hashed into `was` once keyed. */
  was?: { path: string; routeFk: number; topType: string }[]
  wasLines?: Record<number, null | string>
}

/** A topo line a route move or merge deletes, as both the device and the server can name it. */
export interface OffBlockLine {
  path: null | string
  route: string
  topoId: number
}

/** A kept save back by device serial, as the editor keys routes; a route the device no longer holds drops out. */
export function keyedByNid<Line extends { routeFk: RouteKey }>(
  { lines, touched }: { lines: Line[]; touched?: RouteKey[] },
  nids: Map<string, number>,
) {
  const nid = (key: RouteKey) => (typeof key === 'number' ? key : nids.get(key))
  return {
    lines: lines.flatMap((line) => {
      const routeFk = nid(line.routeFk)
      return routeFk == null ? [] : [{ ...line, routeFk }]
    }),
    touched: touched?.flatMap((key) => nid(key) ?? []),
  }
}

/** The save keyed by route uuid, so it still names its routes once one made offline uploads and gets a serial. */
export function keyedByUuid({ lines, topoId, touched, was, wasLines }: EditorSave, uuids: Map<number, string>) {
  const key = (routeFk: number): RouteKey => uuids.get(routeFk) ?? routeFk
  return {
    lines: lines.map((line) => ({ ...line, routeFk: key(line.routeFk) })),
    topoId,
    touched: touched?.map(key),
    was: was && topoLinesWasFingerprint(was.map((line) => ({ ...line, routeFk: key(line.routeFk) }))),
    wasLines:
      wasLines && Object.fromEntries(Object.entries(wasLines).map(([route, path]) => [key(Number(route)), path])),
  }
}

/** The lines a route move or merge would delete, across topos: a redrawn line refuses even at the same count. */
export function offBlockLinesFingerprint(lines: OffBlockLine[]): string {
  const sorted = lines
    .map((line) => [line.topoId, line.route, line.path] as const)
    .sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : String(a[2]) < String(b[2]) ? -1 : 1))

  return `${sorted.length}-${fingerprint(JSON.stringify(sorted))}`
}

/** The lines a topo editor loaded, so a Save proves what it replaces. Route ids alone, because
 *  `erased()` deletes on route membership: hashing paths would refuse a save after a mere nudge. */
export function topoLinesFingerprint(routeFks: RouteKey[]): string {
  const sorted = [...new Set(routeFks)].sort(byKey)

  return `${sorted.length}-${fingerprint(JSON.stringify(sorted))}`
}

/** The lines a topo editor loaded, by route id, stored `path` text and top type: unlike `known`, a line someone
 *  else redrew no longer matches. */
export function topoLinesWasFingerprint(lines: { path: string; routeFk: RouteKey; topType: string }[]): string {
  const sorted = lines.map((line) => [line.routeFk, line.path, line.topType] as const).sort((a, b) => byKey(a[0], b[0]))

  return `${sorted.length}-${fingerprint(JSON.stringify(sorted))}`
}
