import { afterEach, expect, it } from 'vitest'
import { formatRain, formatWind, setUnitPreference } from './units.svelte'

afterEach(() => setUnitPreference(null))

it('follows a change of the unit preference', () => {
  setUnitPreference('metric')
  expect([formatWind(10), formatRain(2.54)]).toEqual(['10 km/h', '2.5 mm'])

  setUnitPreference('imperial')
  expect([formatWind(10), formatRain(2.54)]).toEqual(['6 mph', '0.1 in'])
})
