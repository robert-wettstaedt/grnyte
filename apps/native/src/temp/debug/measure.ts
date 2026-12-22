/** The checkpoint's bars: cold start to the first map row, first sync of a fresh install. */
const BARS_MS = { coldStart: 2000, firstSync: 15_000 }

/** Milliseconds since React Native's startup time: the runtime's start on Android, later than the process's. */
export interface Marks {
  /** The first non-empty result of one collection-backed query. */
  collectionRows?: number
  connect?: number
  /** The first non-empty result of the map's place query. */
  mapRows?: number
  /** Each stream priority's first sync. */
  priorities?: Record<number, number>
  synced?: number
}

export interface Result {
  bar?: number
  ms: number
  name: string
  pass?: boolean
}

const against = (name: string, ms: number, bar: number): Result => ({ bar, ms, name, pass: ms < bar })

export function measure({ collectionRows, connect, mapRows, priorities = {}, synced }: Marks): Result[] {
  const results: Result[] = []
  if (mapRows != null) results.push(against('cold start, map', mapRows, BARS_MS.coldStart))
  if (collectionRows != null) results.push({ ms: collectionRows, name: 'cold start, collection' })
  if (connect == null) return results
  for (const [priority, at] of Object.entries(priorities)) {
    results.push({ ms: at - connect, name: `first sync, priority ${priority}` })
  }
  if (synced != null) results.push(against('first sync', synced - connect, BARS_MS.firstSync))
  return results
}

/** The middle run, the upper of the two for an even count. */
export function median(runs: number[]): number | undefined {
  return [...runs].sort((a, b) => a - b)[Math.floor(runs.length / 2)]
}
