import { spotAt, type Spot } from '../../../../forms/edit/edited'
import { OLD } from '../../../../map/location/features'

/** Milliseconds a position may be old. Android renews approximate ones once in ten minutes. */
export const ageLimit = (approximate: boolean) => (approximate ? OLD : 60_000)

interface Taken {
  coordinates: { latitude: number; longitude: number }
  /** When, not when it arrived: the system falls back to its last known one, however old. */
  timestamp: number
}

/** Where the device is, for a block. An approximate position is a rough guess. */
export function spotOf(position: null | Taken, approximate: boolean, now: number): Spot | undefined {
  if (position == null || now - position.timestamp > ageLimit(approximate)) return undefined
  const { latitude, longitude } = position.coordinates
  return spotAt(latitude, longitude, approximate)
}
