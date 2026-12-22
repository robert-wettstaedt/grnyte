import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import { useEffect, useRef, useState } from 'react'
import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { isDue, nextPictures, picturesFor, type Picture } from './imageQueue'
import { dotImage, markerImage, type MarkerImage } from './images'

/** Marker images drawn per frame: over a hundred in one froze a pinch on the web. */
const GROUP = 16
/** Images handed to the map at once: every hand-over lays all its tiles out again. */
const BATCH = 256

// Drawn once per session, whichever map asks.
const drawn = new Map<string, MarkerImage>()

/** The images of `places`, drawn a group per frame in the order their tiers show from `zoom`, and handed over in
 *  batches: first those that show now. */
export function useMarkerImages(places: Place[], scheme: Scheme, zoom: number): Record<string, MarkerImage>[] {
  const [groups, setGroups] = useState<Record<string, MarkerImage>[]>([])
  /** The names already handed to the map. */
  const sent = useRef(new Set<string>())

  useEffect(() => {
    const theme = MAP_THEMES[scheme]
    const dot: Picture[] = places.length > 0 ? [{ name: `dot-${scheme}`, place: places[0], shown: true }] : []
    const wanted = [...dot, ...picturesFor(places, scheme, zoom)]
    // Drawn here and not handed over yet: a later run finds them in `drawn`.
    const taken = new Set(sent.current)
    let batch: Picture[] = []
    let frame = requestAnimationFrame(function draw() {
      const next = nextPictures(wanted, taken, GROUP, drawn)
      for (const { name, place } of next) {
        if (!drawn.has(name)) drawn.set(name, name === dot[0]?.name ? dotImage(theme) : markerImage(place, theme))
        taken.add(name)
      }
      batch.push(...next)
      const left = wanted.filter(({ name }) => !taken.has(name))
      if (isDue(batch, left, BATCH)) {
        const images = Object.fromEntries(batch.map(({ name }) => [name, drawn.get(name)!]))
        for (const { name } of batch) sent.current.add(name)
        batch = []
        setGroups((before) => [...before, images])
      }
      if (left.length > 0) frame = requestAnimationFrame(draw)
    })
    return () => cancelAnimationFrame(frame)
  }, [places, scheme, zoom])
  return groups
}
