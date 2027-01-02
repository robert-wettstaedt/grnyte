import { createContext } from 'react'

/** Where a link in somebody's text leads inside the app. */
export interface Openers {
  /** A page by the web app's path, such as `/routes/12`. */
  page: (path: string) => void
  /** A place by its key, such as `area-7`. */
  place: (key: string) => void
}

/** Set by what shows the text. Without it a link into the app does nothing, as in a story. */
export const LinkOpeners = createContext<Openers>({ page: () => undefined, place: () => undefined })
