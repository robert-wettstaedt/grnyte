/** When the takeover is over, in seconds after the splash. */
export const OVER = 0.5

const OPENS = 0.35

/** The entrance's light starts at 0.44 and is over at 1.62. Here it takes 0.4 s. */
export function lightTime(seconds: number) {
  'worklet'
  return 0.44 + seconds * 2.95
}

/** How far the logo has opened into the app: it fades with its ground and grows a little, eased out. */
export function opened(seconds: number) {
  'worklet'
  const share = Math.min(1, Math.max(0, (seconds - OPENS) / (OVER - OPENS)))
  const done = 1 - (1 - share) ** 2
  return { opacity: 1 - done, scale: 1 + 0.12 * done }
}
