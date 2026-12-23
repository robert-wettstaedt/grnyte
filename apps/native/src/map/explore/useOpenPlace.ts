import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import type { Place } from '../markers/places/places'
import { usePlaces } from '../markers/places/usePlaces'
import type { Matches } from './match/useMatches'
import { askedFor, openPlace, requestOf, settled, type Open } from './open'

/** What the map draws and the place open on it. A link's `?place=block-12` asks for that place, as an address of the web does. */
// fallow-ignore-next-line complexity -- joins the router and the database; its rules are tested in open.ts
export function useOpenPlace(matches: Matches | undefined) {
  const { place: param } = useLocalSearchParams<{ place?: string | string[] }>()
  // Twice in one link, it is a new list on every render.
  const linked = typeof param === 'string' ? param : undefined
  const [open, setOpen] = useState<Open>()
  const [asking, setAsking] = useState<string>()
  const drawn = usePlaces(matches, open?.key)

  // Taken out of the address once asked for, or the same link would do nothing the second time.
  useEffect(() => {
    if (linked != null) router.setParams({ place: undefined })
  }, [linked])
  if (linked !== asking) setAsking(linked)

  const place = openPlace(open, drawn)
  // A new link wins over the place it finds open.
  const next = linked != null && linked !== asking ? askedFor(open, linked) : settled(open, place)
  if (next !== open) setOpen(next)

  return {
    asked: requestOf(open),
    place,
    places: drawn?.places,
    select: (chosen: Place | undefined) => setOpen(chosen && { key: chosen.key, place: chosen }),
    /** Moves the map to the open place again. */
    showAgain: () => setOpen((now) => now && askedFor(now, now.key, now.place)),
  }
}
