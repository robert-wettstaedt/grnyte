import { MAP_SQL } from '@grnyte/shared/powersync/sql'
import { usePowerSync, useQuery, useStatus } from '@powersync/react'
import { eq, useLiveQuery } from '@tanstack/react-db'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Button } from 'react-native'
import { useSignedIn } from '../../sync/collections'
import { marks as startMarks } from '../../sync/native'
import { measure, median, type Marks, type Result } from './measure'
import { clear, read, write } from './stored'

const START = (performance as unknown as { rnStartupTiming?: { startTime?: number } }).rnStartupTiming?.startTime ?? 0
const PRIORITIES = [0, 1, 2, 3]
const RUNS = 'debug.runs'
type Runs = Record<string, number[]>

const verdict = (result: Result) => (result.pass == null ? '' : result.pass ? ' (pass)' : ' (miss)')

/** Cold start on a synced store, first sync on a fresh one: which of the two this launch measures, and its numbers. */
export function useMeasure(transport: string) {
  const db = usePowerSync()
  const status = useStatus()
  const { collections } = useSignedIn()

  // The map's place query, and one collection-backed query: the routes of the first block.
  const map = useQuery<{ nid: number }>(MAP_SQL)
  const firstBlock = map.data[0]?.nid ?? -1
  const routesOfBlock = useLiveQuery(
    (q) => q.from({ route: collections.routes }).where(({ route }) => eq(route.block_fk, firstBlock)),
    [firstBlock],
  )

  const [fresh, setFresh] = useState<boolean>()
  useEffect(() => void db.waitForReady().then(() => setFresh(db.currentStatus.hasSynced !== true)), [db])

  const at = useReached({
    collectionRows: routesOfBlock.data.length > 0,
    mapRows: map.data.length > 0,
    synced: status.hasSynced === true,
    ...Object.fromEntries(PRIORITIES.map((p) => [`p${p}`, status.statusForPriority(p)?.hasSynced === true])),
  })
  const firstSync: Marks = {
    connect: startMarks.connect == null ? undefined : startMarks.connect - START,
    priorities: Object.fromEntries(PRIORITIES.filter((p) => at[`p${p}`] != null).map((p) => [p, at[`p${p}`]!])),
    synced: at.synced,
  }
  const results =
    fresh == null ? [] : measure(fresh ? firstSync : { collectionRows: at.collectionRows, mapRows: at.mapRows })
  const { clearRuns, runs } = useRuns(results, transport)

  return {
    controls: <Button onPress={clearRuns} title="Clear the runs" />,
    lines: [
      fresh ? 'fresh install' : 'synced store',
      ...results.map((result) => `${result.name}: ${Math.round(result.ms)} ms${verdict(result)}`),
      ...Object.entries(runs).map(([name, values]) => `median ${name}: ${median(values)} ms of ${values.length} runs`),
    ],
  }
}

/** First-seen times live outside React: the effect marks them, the hook reads them back as a store. */
function createReached() {
  let at: Record<string, number> = {}
  const listeners = new Set<() => void>()
  return {
    get: () => at,
    mark(names: string[]) {
      const first = names.filter((name) => !(name in at))
      if (first.length === 0) return
      const now = performance.now() - START
      at = { ...at, ...Object.fromEntries(first.map((name) => [name, now])) }
      listeners.forEach((listener) => listener())
    },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

/** When each named condition first held, in ms since React Native's startup time. */
function useReached(reach: Record<string, boolean>): Record<string, number> {
  const [reachedAt] = useState(createReached)
  const reached = Object.keys(reach)
    .filter((name) => reach[name])
    .join()
  useEffect(() => reachedAt.mark(reached.split(',').filter(Boolean)), [reached, reachedAt])
  return useSyncExternalStore(reachedAt.subscribe, reachedAt.get)
}

/** This launch's numbers, each joined to its runs once, per transport. */
function useRuns(results: Result[], transport: string) {
  const [runs, setRuns] = useState<Runs>({})
  const saved = useRef(new Set<string>())
  useEffect(() => void read<Runs>(RUNS, {}).then(setRuns), [])
  const measured = results.map((result) => `${transport} ${result.name}=${Math.round(result.ms)}`).join(';')
  useEffect(() => {
    const added = measured.split(';').filter((entry) => entry !== '' && !saved.current.has(entry.split('=')[0]!))
    if (added.length === 0) return
    for (const entry of added) saved.current.add(entry.split('=')[0]!)
    void read<Runs>(RUNS, {}).then((stored) => {
      for (const entry of added) {
        const [name, ms] = entry.split('=') as [string, string]
        stored[name] = [...(stored[name] ?? []), Number(ms)]
      }
      setRuns(stored)
      return write(RUNS, stored)
    })
  }, [measured])
  return { clearRuns: () => void clear(RUNS).then(() => setRuns({})), runs }
}
