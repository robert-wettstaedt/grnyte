import { PROBE_INTERVAL_MS, videoState, type VideoState } from '@grnyte/shared/media/videos'
import { useEffect, useSyncExternalStore } from 'react'
import { useMedia } from './access'
import type { MediaFile } from './files'

/** Videos this device saw play while their row still said pending, so a tile and the viewer never disagree. */
const observed = new Set<string>()
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** What to draw for a video, and a slow look at the host while it is being prepared. `looks: false` only reads. */
export function useVideoState(
  { guid, readiness }: Partial<Pick<MediaFile, 'guid' | 'readiness'>>,
  looks = true,
): VideoState {
  const { online, video } = useMedia()
  const seen = useSyncExternalStore(subscribe, () => guid != null && observed.has(guid))
  const state = videoState(readiness, seen)
  const probed = looks && online && state === 'preparing' ? guid : undefined

  useEffect(() => {
    if (probed == null) return
    const { headers, uri } = video(probed, 'playlist.m3u8')
    const probe = async () => {
      // Unreachable says nothing about the video: the row stays the truth.
      const answer = await fetch(uri, { headers, method: 'HEAD' }).catch(() => undefined)
      if (!answer?.ok) return
      observed.add(probed)
      listeners.forEach((listener) => listener())
    }
    void probe()
    const timer = setInterval(() => void probe(), PROBE_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [probed, video])

  return state
}
