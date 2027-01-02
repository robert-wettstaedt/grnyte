import { createContext, use } from 'react'
import type { Spot } from '../../forms/edit/edited'
import type { EditState } from '../../forms/row/useEditable'
import type { Point } from './path'

/** What the pages of the form that adds a parking spot share. */
export interface ParkingForm {
  /** The sector's number, or undefined while it is read. */
  areaId: number | undefined
  busy: boolean
  /** Leaves the form, after asking where a spot would be lost. */
  cancel: () => void
  /** The map of the first page was moved: leaving would lose that spot. */
  moved: boolean
  onMoved: () => void
  /** The spot was placed, or kept when none is given: the path starts there. */
  onPlaced: (spot: Spot | undefined) => void
  onPoints: (points: readonly Point[]) => void
  /** The walking path, from the parking spot on. Empty until that is placed. */
  points: readonly Point[]
  save: () => void
  /** The area is no sector, so it takes no parking. */
  sectorless: boolean
  spot: null | Spot
  state: EditState
}

export const ParkingContext = createContext<ParkingForm | undefined>(undefined)

export function useParkingForm() {
  const form = use(ParkingContext)
  if (form == null) throw new Error('No parking form above')
  return form
}
