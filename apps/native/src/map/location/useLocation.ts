import { Location, LocationAccuracy, LocationProfile, type LocationPermissionResponse } from 'expo-location/next'
import { useEffect, useEffectEvent, useState } from 'react'
import { AppState, Linking, Platform } from 'react-native'
import CompassHeading from 'react-native-compass-heading'
import { m } from '../../paraglide/messages'
import { confirm } from '../../ui/confirm/confirm'
import { toaster } from '../../ui/toast/toaster'
import { isStale, type Position } from './features'
import { eased, hasTurned } from './heading'
import { pressOf } from './press'

/** The reader's position for a map. */
export interface MapLocation {
  /** The location button's press. Answers whether a position will come. */
  locate: () => Promise<boolean>
  position?: Position
  /** The reader allowed it, the map is in view and the position still comes. */
  shown: boolean
}

type Fix = Pick<Position, 'accuracy' | 'at'> & { seen: number }

const unavailable = () => toaster.create({ title: m.map_locationUnavailable(), type: 'error' })

const NO_ACCESS = { approximate: false, granted: false }
const accessOf = ({ accuracy, granted }: LocationPermissionResponse) => ({
  approximate: accuracy === LocationAccuracy.REDUCED,
  granted,
})

/** Reads where the phone is and where it points while `active`, once the reader has allowed it. It never asks by
 *  itself: only `locate` does. */
export function useLocation(active: boolean): MapLocation {
  const { approximate, failed, front, granted, setAccess, setFailed } = useAccess()
  const shown = active && granted && !failed
  const position = useReading(shown && front, approximate, () => setFailed(true))

  async function locate() {
    const allowed = await press(setAccess)
    setFailed((was) => was && !allowed)
    return allowed
  }

  return { locate, position, shown }
}

/** What the reader allowed, read whenever the app comes to the front. */
function useAccess() {
  const [access, setAccess] = useState(NO_ACCESS)
  /** The watch stopped by itself. A press tries again, and so does coming back to the app. */
  const [failed, setFailed] = useState(false)
  /** Not in the background: there iOS would ask by itself once an "allow once" has ended. */
  const [front, setFront] = useState(true)

  useEffect(() => {
    // The answer first, the watch after it: the settings can have changed it.
    const read = () =>
      void Location.getForegroundPermissions().then((answer) => {
        setAccess(accessOf(answer))
        setFailed(false)
        // Left again before the answer came: no watch in the background.
        setFront(AppState.currentState !== 'background')
      })
    read()
    const back = onFrontAndBack(read, () => setFront(false))
    return () => back.remove()
  }, [])

  return {
    ...access,
    failed,
    front,
    setAccess: (answer: LocationPermissionResponse) => setAccess(accessOf(answer)),
    setFailed,
  }
}

/** The app coming to the front and going to the background. Not `inactive`: the system's own prompt is that. */
const onFrontAndBack = (front: () => void, back: () => void) =>
  AppState.addEventListener('change', (state) => {
    if (state === 'active') front()
    if (state === 'background') back()
  })

/** The location button's press: `pressOf` decides, and every answer of the system goes to `onAnswer`. */
async function press(onAnswer: (answer: LocationPermissionResponse) => void) {
  const now = await Location.getForegroundPermissions()
  onAnswer(now)
  const next = pressOf(now, await servicesOn())
  if (next === 'ask') {
    const answer = await Location.requestForegroundPermissions()
    onAnswer(answer)
    return answer.granted
  }
  if (next === 'off') unavailable()
  if (next === 'settings') await offerSettings()
  return next === 'follow'
}

/** Milliseconds between two steps of the cone's turn. */
const FRAME = 33

/** Where the top of the screen points while `on`, eased. */
function useCompass(on: boolean) {
  const [heading, setHeading] = useState<number>()
  useEffect(() => {
    if (!on) return
    let to: number | undefined
    let smooth: number | undefined
    // shortcut: magnetic north, a few degrees off the true one in Europe; `useTrueNorth` once that shows.
    // No cone on a device without a compass.
    void CompassHeading.start(1, (next) => (to = next.heading), {
      onError: () => (to = undefined),
    }).catch(() => false)
    // The compass reports whole degrees: the cone glides between them.
    const glide = setInterval(() => {
      smooth = to == null ? undefined : eased(smooth, to)
      const now = smooth
      setHeading((was) => (now == null || hasTurned(was, now) ? now : was))
    }, FRAME)
    return () => {
      clearInterval(glide)
      // At once, not after the start has answered: by then a newer start may own the one subscription.
      void CompassHeading.stop().catch(() => undefined)
      setHeading(undefined)
    }
  }, [on])

  return heading
}

/** The time an old position is told by. Android only: iOS stops reporting while the phone rests, which is no old
 *  position, so its clock stands still. */
const clock = Platform.OS === 'android' ? Date.now : () => 0

/** Only an exact position has a cone to turn. */
const hasCone = (fix: Fix | undefined, approximate: boolean) => fix != null && !approximate

/** The position and the compass heading while `on`, with the heading turned to the screen. */
function useReading(on: boolean, approximate: boolean, onLost: () => void): Position | undefined {
  const [fix, setFix] = useState<Fix>()
  const [now, setNow] = useState(0)
  const lost = useEffectEvent(onLost)

  useEffect(() => {
    if (!on) return
    const watcher = startWatch(setFix, lost)
    // Android's providers do not say when location is switched off.
    const alive = setInterval(() => {
      setNow(clock())
      if (!Location.hasLocationServicesEnabled()) lost()
    }, 5000)
    return () => {
      clearInterval(alive)
      watcher?.dispose()
      // Kept and shown as old until the next one, as map apps do after a pause.
      setFix((was) => was && { ...was, seen: -Infinity })
    }
  }, [on])

  // After the first position: without a last known one, Android's compass asks for a position of its own.
  const seen = on ? fix : undefined
  const heading = useCompass(hasCone(seen, approximate))
  return (
    seen && {
      accuracy: seen.accuracy,
      approximate,
      at: seen.at,
      heading,
      stale: isStale(seen.seen, now),
    }
  )
}

/** Whether the device's own location switch is on. Android offers to switch it on. */
const servicesOn = async () =>
  Location.hasLocationServicesEnabled() ||
  (Platform.OS === 'android' && (await Location.enableLocationServices().catch(() => false)))

async function offerSettings() {
  const answer = await confirm({
    action: m.map_locationOpenSettings(),
    message: m.map_locationDeniedBody(),
    title: m.map_locationDeniedTitle(),
  })
  if (answer === 'action') await Linking.openSettings()
}

/** `watchPosition` throws where location is switched off; a watch that stops later tells `onLost`. */
function startWatch(onFix: (fix: Fix) => void, onLost: () => void) {
  try {
    return Location.watchPosition({
      onError: onLost,
      onPosition: ({ coordinates: { latitude, longitude }, horizontalAccuracy }) =>
        onFix({ accuracy: horizontalAccuracy ?? undefined, at: [longitude, latitude], seen: Date.now() }),
      profile: LocationProfile.OTHER_NAVIGATION,
    })
  } catch {
    onLost()
  }
}
