import { Host, Slider } from '@expo/ui/swift-ui'
import { accessibilityLabel, frame, tint } from '@expo/ui/swift-ui/modifiers'
import { useRef, useState } from 'react'
import { m } from '../../../../paraglide/messages'

export type SeekBarProps = {
  duration: number
  /** While a finger is on it. */
  onHold: (held: boolean) => void
  onSeek: (to: number) => void
  time: number
}

/** The system's slider over the video's length. The video follows the finger. */
export function SeekBar({ duration, onHold, onSeek, time }: SeekBarProps) {
  /** The finger's value: the player's own would take the thumb out of it. */
  const [held, setHeld] = useState<number>()
  // A ref: a value can arrive before the render that follows the touch or the release.
  const holding = useRef(false)
  return (
    <Host colorScheme="dark" style={{ flex: 1, height: 44 }}>
      <Slider
        // The slider keeps a value it clamped to the stand-in length: a new one once the length is known.
        key={`${duration > 0}`}
        max={Math.max(duration, 0.1)}
        min={0}
        modifiers={[tint('#fff'), accessibilityLabel(m.media_seek()), frame({ height: 44 })]}
        onEditingChanged={(editing) => {
          holding.current = editing
          setHeld(editing ? time : undefined)
          onHold(editing)
        }}
        // Without a finger too: a screen reader moves it in steps.
        onValueChange={(value) => {
          if (holding.current) setHeld(value)
          // Not before the length is known: the slider then reports its own clamping as a change.
          if (duration > 0) onSeek(value)
        }}
        value={held ?? time}
      />
    </Host>
  )
}
