import { useState } from 'react'
import { useMedia } from '../../media/access'
import { m } from '../../paraglide/messages'

interface Load {
  arrived: boolean
  /** The shape the photo told when it loaded. */
  aspect?: number
  /** The attempt that failed: with a new session or connection `MediaImage` tries again. */
  failed?: string
}

/** The shape of each photo that was here, per size: it is there at once when a page or a row draws it again. */
const SEEN = new Map<string, number>()

/**
 * A topo's photo in a size: its source, and whether it is there, on its way or missing, from what its `MediaImage` reports.
 * Whoever calls it is keyed by the path: another photo starts anew.
 */
export function usePhotoLoad(path: string, pixels: 256 | 1024) {
  const { attempt, photo } = useMedia()
  const name = `${pixels} ${path}`
  const [seen] = useState(() => SEEN.get(name))
  const [load, setLoad] = useState<Load>({ arrived: seen != null, aspect: seen })
  return {
    ...load,
    missing: load.failed === attempt,
    onFailed: () => setLoad({ arrived: false, aspect: load.aspect, failed: attempt }),
    onLoaded: (aspect: number) => {
      SEEN.set(name, aspect)
      setLoad({ arrived: true, aspect })
    },
    /** It was there before this was drawn. */
    seen: seen != null,
    source: photo(path, pixels),
  }
}

/** Why there is no photo. */
export const missingWords = (online: boolean) => (online ? m.topos_photoMissing() : m.topos_photoOffline())
