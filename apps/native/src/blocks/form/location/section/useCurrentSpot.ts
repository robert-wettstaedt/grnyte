import { Location, LocationAccuracy, LocationProfile } from 'expo-location/next'
import { useEffect, useRef, useState } from 'react'
import type { Spot } from '../../../../forms/edit/edited'
import { useMapLocation } from '../../../../map/location/read/LocationProvider'
import { m } from '../../../../paraglide/messages'
import { toaster } from '../../../../ui/toast/toaster'
import { ageLimit, spotOf } from './spot'

/** Takes the device's position once, on a press. `stop` ends the wait for it, and so does leaving. `pending` is true
 *  from the press on, `locating` once access is given. */
export function useCurrentSpot(onSpot: (spot: Spot) => void) {
  const { locate } = useMapLocation()
  const [locating, setLocating] = useState(false)
  const pressed = useRef<object>(undefined)
  const stop = () => {
    pressed.current = undefined
    setLocating(false)
  }
  useEffect(
    () => () => {
      pressed.current = undefined
    },
    [],
  )
  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
  const find = async () => {
    if (pressed.current != null) return
    const press = {}
    pressed.current = press
    // Asks for access, or says why there is none.
    const allowed = await locate().catch(() => false)
    if (pressed.current !== press) return
    if (!allowed) return stop()
    setLocating(true)
    const spot = await read()
    if (pressed.current !== press) return
    stop()
    if (spot == null) toaster.create({ title: m.blocks_add_locateError(), type: 'error' })
    else onSpot(spot)
  }
  return { find, locating, pending: () => pressed.current != null, stop }
}

async function read() {
  try {
    // Asked again: what the provider holds is from before the press.
    const { accuracy } = await Location.getForegroundPermissions()
    const approximate = accuracy === LocationAccuracy.REDUCED
    const position = await Location.getPosition({
      // In seconds. A phone at rest gets no new position on iOS.
      maxCachedAge: ageLimit(approximate) / 1000,
      profile: LocationProfile.OTHER_NAVIGATION,
      timeout: 15,
    })
    return spotOf(position, approximate, Date.now())
  } catch {
    // Switched off, or taken away meanwhile.
    return undefined
  }
}
