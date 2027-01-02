import { m } from '../../../paraglide/messages'
import { ORDERS, type ProjectOrder } from './order'

export interface ProjectOrderMenuProps {
  onChange: (order: ProjectOrder) => void
  /** Tells the control of one title from the other's. */
  testID: string
  value: ProjectOrder
}

export const orderOptions = () =>
  (Object.keys(ORDERS) as ProjectOrder[]).map((value) => ({ label: ORDERS[value](), value }))

/** What a screen reader says of the closed control: that it sorts, and by what. */
export const orderSpoken = (value: ProjectOrder) => `${m.sort_sortBy()}, ${ORDERS[value]()}`
