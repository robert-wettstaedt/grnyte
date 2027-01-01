import { MAP_THEMES } from '@grnyte/shared/map/markers/look'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { PixelRatio } from 'react-native'
import type { Sight } from '../../camera/view'
import type { Scheme } from '../layout/features'
import type { Place } from '../places/places'
import { isDue, nextPictures, picturesFor, readyIn, type Picture } from './imageQueue'
import { dotImage, markerImage, type MarkerImage } from './images'
import { IMAGE_MS } from './useSettled'

/** Marker images drawn per frame: over a hundred in one froze a pinch on the web. */
const GROUP = 16
/** Images handed to the map at once: every hand-over lays all its tiles out again. */
const BATCH = 256

// Drawn once per session and display density, whichever map asks.
let cache = { density: 0, images: new Map<string, MarkerImage>() }

/** The images of `places`, drawn a group per frame in the order their tiers show from `zoom`, and handed over in
 *  batches: first those in sight. `onReady` hears of `places` once the map has read those: a marker laid out before its
 *  image is a speck. */
export function useMarkerImages(
  places: Place[],
  scheme: Scheme,
  { sight, zoom }: { sight: () => Sight; zoom: number },
  onReady: (places: Place[]) => void,
): Record<string, MarkerImage>[] {
  const [groups, setGroups] = useState<Record<string, MarkerImage>[]>([])
  /** The names already handed to the map, and when it has read each. */
  const readAt = useRef(new Map<string, number>())
  const tell = useEffectEvent(onReady)

  useEffect(() => {
    const theme = MAP_THEMES[scheme]
    const drawn = drawnImages()
    const dot: Picture[] = places.length > 0 ? [{ name: `dot-${scheme}`, place: places[0], shown: true }] : []
    const order = () => {
      const now = sight()
      return [...dot, ...picturesFor(places, scheme, now.zoom ?? zoom, now.box)]
    }
    let wanted = order()
    // Drawn here and not handed over yet: a later run finds them in `drawn`.
    const taken = new Set(readAt.current.keys())
    let waiting = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let frame: number | undefined = requestAnimationFrame(draw)

    function draw() {
      for (const { name, place } of nextPictures(wanted, taken, GROUP, drawn)) {
        if (!drawn.has(name)) drawn.set(name, name === dot[0]?.name ? dotImage(theme) : markerImage(place, theme))
        taken.add(name)
      }
      const left = wanted.filter(({ name }) => !taken.has(name))
      const batch = wanted.filter(({ name }) => taken.has(name) && !readAt.current.has(name))
      if (isDue(batch, left, BATCH)) {
        const images = Object.fromEntries(batch.map(({ name }) => [name, drawn.get(name)!]))
        for (const { name } of batch) readAt.current.set(name, Date.now() + IMAGE_MS)
        setGroups((before) => [...before, images])
        // The map can have moved: what shows now comes next.
        wanted = order()
      }
      frame = left.length > 0 ? requestAnimationFrame(draw) : undefined
      if (waiting && readyIn(wanted, readAt.current, Date.now()) != null) swap()
    }

    /** Asks again what is in sight: the map can have moved since. */
    function swap() {
      wanted = order()
      const wait = readyIn(wanted, readAt.current, Date.now())
      waiting = wait == null
      if (wait === 0) tell(places)
      else if (wait != null) timer = setTimeout(swap, wait)
      else frame ??= requestAnimationFrame(draw)
    }

    return () => {
      if (frame != null) cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [places, scheme, sight, zoom])
  return groups
}

function drawnImages() {
  const density = PixelRatio.get()
  if (cache.density !== density) cache = { density, images: new Map() }
  return cache.images
}
