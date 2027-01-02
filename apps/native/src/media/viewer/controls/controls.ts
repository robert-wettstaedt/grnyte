const HIDE_AFTER_MS = 3000

export type Controls = ReturnType<typeof createControls>
export type Hold = 'menu' | 'scrub'

/** `timed` is a video that can play, `manual` a photo, `pinned` a page with nothing to hide them for. */
export type Mode = 'manual' | 'pinned' | 'timed'

/** Whether the viewer's controls show. */
export function createControls(onChange: (shown: boolean) => void) {
  let shown = true
  let mode: Mode = 'manual'
  let playing = false
  let keep = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const holds = new Set<Hold>()

  const show = (next: boolean) => {
    if (shown === next) return
    shown = next
    onChange(next)
  }
  const arm = () => {
    clearTimeout(timer)
    if (mode === 'timed' && playing && holds.size === 0 && !keep) timer = setTimeout(() => show(false), HIDE_AFTER_MS)
  }
  const reveal = () => {
    show(true)
    arm()
  }

  return {
    destroy: () => clearTimeout(timer),
    hold(hold: Hold, on: boolean) {
      if (on) {
        holds.add(hold)
        reveal()
      } else if (holds.delete(hold)) arm()
    },
    reset(next: Mode) {
      mode = next
      holds.clear()
      reveal()
    },
    reveal,
    /** A screen reader is on: a hidden control could not be reached. */
    setKeep(next: boolean) {
      keep = next
      if (next) reveal()
      else arm()
    },
    /** Really playing: not paused, ended or waiting. */
    setPlaying(next: boolean) {
      playing = next
      arm()
    },
    get shown() {
      return shown
    },
    /** Told once it cannot become a double tap. */
    tap() {
      if (mode === 'pinned' || holds.size > 0 || keep) return
      if (!shown) return reveal()
      clearTimeout(timer)
      show(false)
    },
  }
}
