import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../../../paraglide/messages'
import { TOUCH_GROUND } from '../../bar/BarButton'
import { BarFade, LOWER_SHADE } from '../../bar/BarFade'
import type { Hold } from '../../controls/controls'
import { clock } from '../playback'
import type { Playback } from '../usePlayback'
import { SeekBar } from './SeekBar'
import { SpeedMenu } from './SpeedMenu'
import { ToolButton } from './ToolButton'

type Props = {
  /** How much of the viewer's lower edge it takes. */
  onHeight: (height: number) => void
  onHold: (hold: Hold, on: boolean) => void
  /** Every press on a control. */
  onUse: () => void
  playback: Playback
  shown: boolean
}

/** The playback controls over the lower edge of a video: the seek bar between both times, then the buttons. */
export function Transport({ onHeight, onHold, onUse, playback, shown }: Props) {
  const insets = useSafeAreaInsets()
  const { duration, muted, playing, time } = playback
  const used =
    <Args extends unknown[]>(action: (...args: Args) => void) =>
    (...args: Args) => {
      onUse()
      action(...args)
    }
  // Nothing to step through before the video is known. Not `waiting`: every step loads for a moment.
  const steps = shown && !playing && playback.duration > 0
  return (
    <View
      importantForAccessibility={shown ? 'auto' : 'no-hide-descendants'}
      onLayout={({ nativeEvent: { layout } }) => onHeight(layout.height)}
      // Its own touches: under a press or a drag here the page would be tapped, zoomed or turned as well.
      // Hidden, each part refuses them and leaves the screen reader by itself: hidden as a whole, iOS closes the
      // open speed menu.
      pointerEvents={shown ? 'auto' : 'box-none'}
      style={[
        styles.place,
        { paddingBottom: insets.bottom + 12, paddingLeft: insets.left + 16, paddingRight: insets.right + 16 },
      ]}
    >
      <BarFade shown={shown} style={[StyleSheet.absoluteFill, LOWER_SHADE]} />
      <BarFade shown={shown} style={styles.row}>
        <Text maxFontSizeMultiplier={1.6} style={styles.time}>
          {clock(time)}
        </Text>
        <SeekBar duration={duration} onHold={(held) => onHold('scrub', held)} onSeek={playback.seek} time={time} />
        <Text maxFontSizeMultiplier={1.6} style={styles.time}>
          {clock(duration)}
        </Text>
      </BarFade>
      <View pointerEvents="box-none" style={styles.row}>
        <ToolButton
          icon={playing ? 'pause' : 'play'}
          label={playing ? m.media_pause() : m.media_play()}
          onPress={used(playback.togglePlay)}
          shown={shown}
          testID="play"
        />
        <ToolButton
          icon="step-back"
          label={m.media_stepBack()}
          onPress={used(() => playback.step(-1))}
          shown={steps}
          testID="stepBack"
        />
        <ToolButton
          icon="step-forward"
          label={m.media_stepForward()}
          onPress={used(() => playback.step(1))}
          shown={steps}
          testID="stepForward"
        />
        <View pointerEvents="none" style={styles.room} />
        <ToolButton
          icon={muted ? 'volume-off' : 'volume-1'}
          label={muted ? m.media_unmute() : m.media_mute()}
          onPress={used(playback.toggleMute)}
          shown={shown}
          testID="mute"
        />
        <SpeedMenu
          onHold={(open) => onHold('menu', open)}
          onSpeed={used(playback.setSpeed)}
          onUse={onUse}
          shown={shown}
          speed={playback.speed}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  place: { backgroundColor: TOUCH_GROUND, bottom: 0, gap: 4, left: 0, paddingTop: 32, position: 'absolute', right: 0 },
  room: { flex: 1 },
  row: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  time: { color: '#fff', fontSize: 13, fontVariant: ['tabular-nums'], fontWeight: '500' },
})
