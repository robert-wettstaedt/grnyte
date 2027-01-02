import { Host } from '@expo/ui'
import { Slider } from '@expo/ui/jetpack-compose'
import { fillMaxWidth, semantics } from '@expo/ui/jetpack-compose/modifiers'
import { useState } from 'react'
import { m } from '../../../../paraglide/messages'
import type { SeekBarProps } from './SeekBar'

/** As `SeekBar.tsx`: Material's slider, which tells the end of a drag and not its start. */
export function SeekBar({ duration, onHold, onSeek, time }: SeekBarProps) {
  const [held, setHeld] = useState<number>()
  return (
    <Host style={{ flex: 1, height: 48 }}>
      <Slider
        colors={{ activeTrackColor: '#fff', inactiveTrackColor: '#ffffff55', thumbColor: '#fff' }}
        max={Math.max(duration, 0.1)}
        min={0}
        modifiers={[fillMaxWidth(), semantics({ contentDescription: m.media_seek() })]}
        onValueChange={(value) => {
          if (held == null) {
            onHold(true)
            // Kept still: a later value would arrive after the release and throw the thumb back.
            setHeld(value)
          }
          onSeek(value)
        }}
        onValueChangeFinished={() => {
          setHeld(undefined)
          onHold(false)
        }}
        value={held ?? time}
      />
    </Host>
  )
}
