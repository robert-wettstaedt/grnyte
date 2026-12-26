import { usePathname } from 'expo-router'
import { useEffect, useState } from 'react'
import { useReducedMotion } from '../../loading/reducedMotion'
import { endSplash, splashIsUp, untilGone } from './splash'
import { Takeover } from './Takeover'

/** In milliseconds. A device that never synced its profile waits on a spinner, and the splash must not hide that. */
const LIMIT = 1000

/**
 * Lets a signed-in start out of its splash once its first page `stands`: building the app up under the takeover would
 * stop it halfway. After signing in the splash is long gone, so nothing plays.
 */
export function SplashExit({ stands }: { stands: boolean }) {
  const still = useReducedMotion()
  // The empty page over the tabs, where every start without a link stands first.
  const plain = usePathname() === '/'
  const [plays, setPlays] = useState(() => splashIsUp() && !still && plain)
  const [gone, setGone] = useState(false)
  useEffect(() => {
    if (stands) return void endSplash().then(() => setGone(true))
    const late = setTimeout(() => {
      setPlays(false)
      void endSplash()
    }, LIMIT)
    return () => clearTimeout(late)
  }, [stands])
  return plays && <Takeover onOver={() => setPlays(false)} wait={untilGone(stands, gone)} />
}
