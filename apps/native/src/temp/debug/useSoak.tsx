import { useStatus } from '@powersync/react'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useEffect, useRef, useState } from 'react'
import { AppState, Button } from 'react-native'
import { soak, type Sample } from './soak'
import { clear, read, write } from './stored'

const SAMPLE_MS = 10_000
const KEYS = { samples: 'debug.soak', starts: 'debug.starts' }

/** Process starts, counted once per process. */
const starts = read(KEYS.starts, 0).then(async (before) => {
  await write(KEYS.starts, before + 1)
  return before + 1
})

/** The soak: a status sample every 10 s and on every return, kept across process starts, the display kept awake. */
export function useSoak() {
  const status = useStatus()
  const latest = useRef(status)
  const [samples, setSamples] = useState<Sample[]>()
  const [processStarts, setProcessStarts] = useState(1)

  useEffect(() => {
    latest.current = status
  })
  useEffect(() => {
    void read<Sample[] | undefined>(KEYS.samples, undefined).then(setSamples)
    void starts.then(setProcessStarts)
  }, [])

  const soaking = samples != null
  useEffect(() => {
    if (!soaking) return
    const sample = () =>
      setSamples((before) => {
        const { connected, lastSyncedAt } = latest.current
        const now = {
          active: AppState.currentState === 'active',
          connected,
          syncedAt: lastSyncedAt?.getTime(),
          t: Date.now(),
        }
        const next = [...(before ?? []), now]
        void write(KEYS.samples, next)
        return next
      })
    const timer = setInterval(sample, SAMPLE_MS)
    const subscription = AppState.addEventListener('change', sample)
    void activateKeepAwakeAsync('soak')
    return () => {
      clearInterval(timer)
      subscription.remove()
      void deactivateKeepAwake('soak')
    }
  }, [soaking])

  const start = async () => {
    await write(KEYS.starts, 1)
    await write(KEYS.samples, [])
    setProcessStarts(1)
    setSamples([])
  }
  const stop = () => clear(KEYS.samples).then(() => setSamples(undefined))
  const summary =
    samples == null
      ? 'not running'
      : `${JSON.stringify(soak({ samples, starts: processStarts }))} over ${samples.length} samples`

  return {
    controls: (
      <Button onPress={() => void (soaking ? stop() : start())} title={soaking ? 'Stop the soak' : 'Start the soak'} />
    ),
    lines: [`soak: ${summary}`],
  }
}
