import type { VideoPlayerStatus } from 'expo-video'

export const SPEEDS = [0.25, 0.5, 0.75, 1, 1.5, 2]

/** A frame of a video at 30 a second: most are, none says so, and the step is never shown as exact. */
const STEP_SECONDS = 1 / 30
/** As near as the seek bar gets to the end. */
const END_SECONDS = 0.1

/** A speed as "1.5x" in a language. */
export const speedNames = (locale: string) => {
  const format = new Intl.NumberFormat(locale)
  return (value: number) => `${format.format(value)}x`
}

export const stepTo = (time: number, direction: -1 | 1, duration: number) =>
  Math.max(0, Math.min(duration, time + direction * STEP_SECONDS))

/** Short of the very end, where a player shows no frame. */
export const seekTo = (to: number, duration: number) => (duration > 0 ? Math.min(to, duration - END_SECONDS / 2) : to)

/** How long a player may still tell the time from before a seek. */
const SEEK_MS = 2000

/** A time the player tells from before a seek has arrived: shown, it would throw the seek bar back. */
export const beforeSeek = (told: number, sought: undefined | { at: number; when: number }, now: number) =>
  sought != null && now - sought.when < SEEK_MS && Math.abs(told - sought.at) > 1

export function clock(seconds: number) {
  if (!Number.isFinite(seconds)) return '0:00'
  return `${Math.floor(seconds / 60)}:${`${Math.floor(seconds % 60)}`.padStart(2, '0')}`
}

/** A video that stopped at its last moment, played or dragged there. */
export const atEnd = (at: { duration: number; playing: boolean; time: number }) =>
  !at.playing && at.duration > 0 && at.duration - at.time <= END_SECONDS

/** Not at the end, where nothing is left to load. */
export const waiting = (status: VideoPlayerStatus, end: boolean) => (status === 'loading' || status === 'idle') && !end

/** A failed stream is loaded again once the session or the connection is another one than it started with. */
export const triesAgain = (status: VideoPlayerStatus, startedAs: string, attempt: string) =>
  status === 'error' && startedAs !== attempt
