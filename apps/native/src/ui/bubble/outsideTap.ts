/** How long a closed popover still fades, in milliseconds. The second of two quick taps inside it lands in that time. */
const FADE = 400

let close: (() => void) | undefined
let fadedAt = 0

/** Keeps taps from the app until the returned function runs and the bubble has faded. */
export function bubbleOpens(onClose: () => void) {
  close = onClose
  return () => {
    if (close === onClose) close = undefined
    fadedAt = performance.now() + FADE
  }
}

/**
 * For the view around the whole app: SwiftUI passes the tap that closes a popover on to what lies under it. The tap closes
 * the bubble from here too, or one that iOS removes without a word would keep every tap from the app.
 */
export const swallowsOutsideTap = {
  onStartShouldSetResponderCapture: () => {
    const open = close
    open?.()
    return open != null || performance.now() < fadedAt
  },
}
