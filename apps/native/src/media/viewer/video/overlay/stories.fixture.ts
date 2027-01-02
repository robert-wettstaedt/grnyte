import type { Playback } from '../usePlayback'

const nothing = () => undefined

export const aPlayback = (playback: Partial<Playback> = {}): Playback => ({
  duration: 83,
  end: false,
  failed: false,
  moving: true,
  muted: true,
  playing: true,
  repeat: nothing,
  seek: nothing,
  setSpeed: nothing,
  speed: 1,
  status: 'readyToPlay',
  step: nothing,
  time: 27,
  toggleMute: nothing,
  togglePlay: nothing,
  waiting: false,
  ...playback,
})
