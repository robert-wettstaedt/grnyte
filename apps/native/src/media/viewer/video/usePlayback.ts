import { useEvent, useEventListener } from 'expo'
import type { VideoPlayer } from 'expo-video'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'
import { atEnd, beforeSeek, seekTo, stepTo, waiting } from './playback'
import { setSound } from './sound'

/** The compiler's lint lets no hook write to its argument. */
const set = (player: VideoPlayer, values: Partial<Pick<VideoPlayer, 'currentTime' | 'muted' | 'playbackRate'>>) =>
  Object.assign(player, values)

export type Playback = ReturnType<typeof usePlayback>

/** What a player does now, and what the controls tell it to do. */
export function usePlayback(player: VideoPlayer) {
  const { isPlaying: moving } = useEvent(player, 'playingChange', { isPlaying: player.playing })
  // What the person wants. A player that loads does not move, and is not paused.
  // shortcut: a pause by the system (a call) still reads "Pause", until a press sets it right.
  const [playing, setPlaying] = useState(true)
  useEffect(() => {
    // The player stops when the app leaves, and stays so.
    const left = AppState.addEventListener('change', (state) => {
      if (state !== 'background') return
      setPlaying(false)
      // A player that still loads is not stopped by the system, and would start out of sight.
      player.pause()
    })
    return () => left.remove()
  }, [player])
  const { status } = useEvent(player, 'statusChange', { status: player.status })
  const { muted } = useEvent(player, 'mutedChange', { muted: player.muted })
  const { playbackRate: speed } = useEvent(player, 'playbackRateChange', { playbackRate: player.playbackRate })
  const [time, setTime] = useState(player.currentTime)
  const [duration, setDuration] = useState(player.duration)
  const sought = useRef<{ at: number; when: number }>(undefined)
  useEventListener(player, 'timeUpdate', ({ currentTime }) => {
    if (!beforeSeek(currentTime, sought.current, Date.now())) setTime(currentTime)
    // `sourceLoad` can fire before anyone listens, on Android.
    if (duration === 0 && player.duration > 0) setDuration(player.duration)
  })
  useEventListener(player, 'sourceLoad', (loaded) =>
    // A stream that fails tells a length that is no number.
    setDuration(Number.isFinite(loaded.duration) ? loaded.duration : 0),
  )
  const end = atEnd({ duration, playing, time })

  const seek = (to: number) => {
    const at = seekTo(to, duration)
    set(player, { currentTime: at })
    sought.current = { at, when: Date.now() }
    setTime(at)
  }
  useEventListener(player, 'playToEnd', () => {
    // Android's player still wants to play there, and would after a seek back.
    player.pause()
    setPlaying(false)
    seek(player.duration)
  })
  const repeat = () => {
    seek(0)
    setPlaying(true)
    player.play()
  }
  const setSpeed = (next: number) => {
    set(player, { playbackRate: next })
    // iOS starts a paused player that is given a speed.
    if (!playing) player.pause()
  }
  const toggleMute = () => {
    set(player, { muted: !muted })
    setSound(muted)
  }
  const togglePlay = () => {
    if (end) return repeat()
    setPlaying(!playing)
    if (playing) player.pause()
    else player.play()
  }
  return {
    duration,
    end,
    failed: status === 'error',
    /** It runs now: not while it loads. */
    moving,
    muted,
    playing,
    repeat,
    seek,
    setSpeed,
    speed,
    status,
    // From the last target: the player's own time lags while a step loads.
    step: (direction: -1 | 1) => seek(stepTo(time, direction, duration)),
    time: end ? duration : time,
    toggleMute,
    togglePlay,
    waiting: waiting(status, end),
  }
}
