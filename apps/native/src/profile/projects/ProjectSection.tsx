import { ProfileSection } from '../ProfileSection'
import type { CardOptions } from '../routes/cardLink'
import { RouteCard } from '../routes/RouteCard'
import type { RouteRow } from '../routes/routes'
import type { ProjectOrder } from './order/order'
import { ProjectOrderMenu } from './order/ProjectOrderMenu'

interface Props extends Pick<CardOptions, 'gradeOf' | 'onOpen' | 'types'>, Required<Pick<CardOptions, 'detailOf'>> {
  /** How many projects the list has. */
  count: number
  /** The routes are on their way. */
  loading: boolean
  onAll: () => void
  onOrder: (order: ProjectOrder) => void
  order: ProjectOrder
  /** The first of the list, in its order. */
  routes: readonly RouteRow[]
  /** Of the control; the last row's ends in "-all". */
  testID: string
  title: string
}

/** A list of projects on a climber's profile: its title with the order, and the card of its first routes. */
export function ProjectSection({ onOrder, order, testID, title, ...card }: Props) {
  return (
    <>
      <ProfileSection title={title}>
        <ProjectOrderMenu onChange={onOrder} testID={testID} value={order} />
      </ProfileSection>
      <RouteCard {...card} testID={`${testID}-all`} />
    </>
  )
}
