import { useState } from 'react'
import type { Place } from '../../markers/places/places'
import { usePlaces } from '../../markers/places/usePlaces'
import type { Matches } from '../match/useMatches'
import { openPlace } from './open'

/** What the map draws, and the place whose key is `open` as it draws it. */
export function useOpenPlace(matches: Matches | undefined, open: string | undefined) {
  const drawn = usePlaces(matches, open)
  const [seen, setSeen] = useState<Place>()
  const place = openPlace(open, seen, drawn)
  if (place != null && place !== seen) setSeen(place)
  return { place, places: drawn?.places }
}
