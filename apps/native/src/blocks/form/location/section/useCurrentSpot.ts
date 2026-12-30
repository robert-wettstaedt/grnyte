import { Location, LocationAccuracy, LocationProfile } from 'expo-location/next'
import { useEffect, useRef, useState } from 'react'
import { Keyboard } from 'react-native'
import type { Spot } from '../../../../forms/edit/edited'
import { useEntering } from '../../../../forms/edit/state/entering'
import { useMapLocation } from '../../../../map/location/read/LocationProvider'
import { m } from '../../../../paraglide/messages'
import { toaster } from '../../../../ui/toast/toaster'
import { ageLimit, spotOf } from './spot'

/** Takes the device's position once, on a press. `stop` ends the wait for it, and so does leaving. `pending` is true
 *  from the press on, `locating` once access is given. */
export function useCurrentSpot(onSpot: (spot: Spot) => void) {
  const { locate } = useMapLocation()
  const [step, setStep] = useState<'asking' | 'locating'>()
  useEntering('pin', step != null)
  const pressed = useRef<object>(undefined)
  const stop = () => {
    pressed.current = undefined
    setStep(undefined)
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
    setStep('asking')
    // As in `Sheet`, for the system's windows.
    Keyboard.dismiss()
    // Asks for access, or says why there is none.
    const allowed = await locate().catch(() => false)
    if (pressed.current !== press) return
    if (!allowed) return stop()
    setStep('locating')
    const spot = await read()
    if (pressed.current !== press) return
    stop()
    if (spot == null) toaster.create({ title: m.blocks_add_locateError(), type: 'error' })
    else onSpot(spot)
  }
  return { find, locating: step === 'locating', pending: () => pressed.current != null, stop }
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
