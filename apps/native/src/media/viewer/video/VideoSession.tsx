import { useVideoPlayer, type VideoPlayer } from 'expo-video'
import { useEffect, useEffectEvent, useState } from 'react'
import { useMedia } from '../../access'
import type { Controls } from '../controls/controls'
import { Repeat } from './overlay/Repeat'
import { Transport } from './overlay/Transport'
import { Waiting } from './overlay/Waiting'
import { triesAgain } from './playback'
import { soundOn } from './sound'
import { usePlayback } from './usePlayback'

/** `gone`: the session ended, and nothing it told holds any more. */
export type Telling = Partial<Told> & Pick<Told, 'id'> & { gone?: true }
/** What a session tells the viewer about the video with this id. */
export type Told = { failed: boolean; id: string; player?: VideoPlayer; room: number }

type Props = {
  controls: Controls
  guid: string
  /** The file's. */
  id: string
  shown: boolean
  /**
   * `failed`: the stream failed, until a try with a new session or connection loads. `player`: while this video is on
   * screen. `room`: what the controls take of the viewer's lower edge.
   */
  tell: (told: Telling) => void
}

/** One video's player and its controls. It lives in the viewer, so a turned phone keeps the video where it is. */
export function VideoSession({ controls, guid, id, shown, tell }: Props) {
  const { attempt, video } = useMedia()
  const source = video(guid, 'playlist.m3u8')
  const player = useVideoPlayer(source, (created) => {
    created.muted = !soundOn()
    // Android's player starts without it, whatever its types say.
    created.preservesPitch = true
    created.timeUpdateEventInterval = 0.1
    created.play()
  })
  const playback = usePlayback(player)
  const { end, failed, moving, status, waiting } = playback
  const [startedAs, setStartedAs] = useState(attempt)
  if (triesAgain(status, startedAs, attempt)) setStartedAs(attempt)

  const goOn = useEffectEvent((at: number) => {
    if (at > 0) playback.seek(at)
    if (playback.playing) player.play()
  })
  const tryAgain = useEffectEvent(() => {
    if (player.status !== 'error') return
    const at = player.currentTime
    void player
      .replaceAsync(video(guid, 'playlist.m3u8'))
      .then(() => goOn(at))
      .catch(() => undefined)
  })
  useEffect(() => tryAgain(), [startedAs])
  useEffect(() => {
    tell({ id, player })
    return () => tell({ gone: true, id })
  }, [id, player, tell])
  useEffect(() => tell({ failed, id }), [failed, id, tell])
  useEffect(() => {
    controls.setPlaying(moving)
    return () => controls.setPlaying(false)
  }, [controls, moving])
  useEffect(() => {
    if (end) controls.reveal()
  }, [controls, end])

  if (failed) return null
  return (
    <>
      {waiting && <Waiting />}
      <Repeat
        onPress={() => {
          controls.reveal()
          playback.repeat()
        }}
        shown={shown && end}
      />
      <Transport
        onHeight={(room) => tell({ id, room })}
        onHold={controls.hold}
        onUse={controls.reveal}
        playback={playback}
        shown={shown}
      />
    </>
  )
}
