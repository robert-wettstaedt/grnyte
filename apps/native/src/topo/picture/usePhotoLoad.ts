import { useState } from 'react'
import { useMedia } from '../../media/access'

interface Load {
  arrived: boolean
  /** The shape the photo told when it loaded. */
  aspect?: number
  /** The attempt that failed: with a new session or connection `MediaImage` tries again. */
  failed?: string
  path: string
}

/** Whether a topo's photo is there, on its way or missing, from what its `MediaImage` reports. `seen`: its shape from an earlier visit. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; the stories of both pictures draw it
export function usePhotoLoad(path: string, seen?: number) {
  const { attempt } = useMedia()
  const [last, setLast] = useState<Load | undefined>(seen == null ? undefined : { arrived: true, aspect: seen, path })
  // Another photo's says nothing about this one.
  const load = last?.path === path ? last : undefined
  return {
    arrived: load?.arrived ?? false,
    aspect: load?.aspect,
    missing: load?.failed === attempt,
    onFailed: () => setLast({ arrived: false, aspect: load?.aspect, failed: attempt, path }),
    onLoaded: (aspect: number) => setLast({ arrived: true, aspect, path }),
  }
}
