import { createContext } from 'react'
import type { HostInstance } from 'react-native'

interface InSight {
  /** The height of the page above the keyboard, 0 while unknown. */
  room: number
  /** Scrolls the page until the whole of a field stands above the keyboard. */
  showWhole: (field: HostInstance | null) => void
}

export const InSightContext = createContext<InSight>({ room: 0, showWhole: () => undefined })
