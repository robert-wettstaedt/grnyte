import { hide, preventAutoHideAsync, setOptions } from 'expo-splash-screen'
import { Platform } from 'react-native'

/** In milliseconds. A canvas draws up to three frames after its page, so iOS keeps the splash over it that long. */
const DRAWS = 100
/** Android draws nothing under the splash, so it fades over the page's first frames. */
const FADES = 100
/** Until Android's splash has surely gone: nobody says when. */
const FADED = 150

let ending: Promise<void> | undefined
let up = false

/** Ends the splash and answers when it is gone, a second call too. Until then the page stands still, as the splash shows it. */
export async function endSplash() {
  if (up) await (ending ??= end())
}

/** Keeps the splash until `endSplash`. Called in module scope: a component is too late. */
export function holdSplash() {
  up = true
  setOptions({ duration: FADES, fade: false })
  void preventAutoHideAsync()
}

export const splashIsUp = () => up

/**
 * In milliseconds, how long a takeover waits for the splash to go, or undefined while nobody can say. Once `ended`,
 * Android's splash fades by itself, so no timer of ours decides: a busy app would hold it up, and the logo with it.
 */
export function untilGone(ended: boolean, gone: boolean) {
  if (Platform.OS === 'android') return ended ? FADED : undefined
  return gone ? 0 : undefined
}

async function end() {
  if (Platform.OS === 'android') {
    hide()
    await passed(FADED)
  } else {
    await passed(DRAWS)
    hide()
  }
  up = false
}

const passed = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
