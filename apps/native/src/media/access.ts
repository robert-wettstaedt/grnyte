import { createContext, use } from 'react'
import type { Sources } from './sources'

export interface MediaAccess extends Sources {
  /** Changes with the token and the connection: an image that failed is tried again once per value. */
  attempt: string
  online: boolean
}

/** Set by the layout for the signed-in account; a story sets its own. */
export const MediaContext = createContext<MediaAccess | undefined>(undefined)

export function useMedia(): MediaAccess {
  const media = use(MediaContext)
  if (media == null) throw new Error('no MediaContext above')
  return media
}
