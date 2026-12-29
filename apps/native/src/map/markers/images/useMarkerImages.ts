import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { PixelRatio } from 'react-native'
import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { isDue, nextPictures, picturesFor, type Picture } from './imageQueue'
import { dotImage, markerImage, type MarkerImage } from './images'
import { IMAGE_MS } from './useSettled'

/** Marker images drawn per frame: over a hundred in one froze a pinch on the web. */
const GROUP = 16
/** Images handed to the map at once: every hand-over lays all its tiles out again. */
const BATCH = 256

// Drawn once per session and display density, whichever map asks.
let cache = { density: 0, images: new Map<string, MarkerImage>() }

/** The images of `places`, drawn a group per frame in the order their tiers show from `zoom`, and handed over in
 *  batches: first those that show now. `onReady` hears of `places` once those are on the map: a marker laid out before
 *  its image is a speck. */
export function useMarkerImages(
  places: Place[],
  scheme: Scheme,
  zoom: number,
  onReady: (places: Place[]) => void,
): Record<string, MarkerImage>[] {
  const [groups, setGroups] = useState<Record<string, MarkerImage>[]>([])
  /** The names already handed to the map. */
  const sent = useRef(new Set<string>())
  /** When the map has read all it was handed. */
  const readAt = useRef(0)
  const tell = useEffectEvent(onReady)

  useEffect(() => {
    const theme = MAP_THEMES[scheme]
    const drawn = drawnImages()
    const dot: Picture[] = places.length > 0 ? [{ name: `dot-${scheme}`, place: places[0], shown: true }] : []
    const wanted = [...dot, ...picturesFor(places, scheme, zoom)]
    // Drawn here and not handed over yet: a later run finds them in `drawn`.
    const taken = new Set(sent.current)
    let batch: Picture[] = []
    let waiting = true
    let timer: ReturnType<typeof setTimeout> | undefined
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
        readAt.current = Date.now() + IMAGE_MS
        setGroups((before) => [...before, images])
      }
      if (waiting && !batch.some(({ shown }) => shown) && !left.some(({ shown }) => shown)) {
        waiting = false
        const left = readAt.current - Date.now()
        if (left <= 0) tell(places)
        else timer = setTimeout(() => tell(places), left)
      }
      if (left.length > 0) frame = requestAnimationFrame(draw)
    })
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [places, scheme, zoom])
  return groups
}

function drawnImages() {
  const density = PixelRatio.get()
  if (cache.density !== density) cache = { density, images: new Map() }
  return cache.images
}
