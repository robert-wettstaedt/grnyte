import { useMemo } from 'react'
import { useLogbook } from '../../ascents/logbook/useLogbook'
import { useOwnTypes } from '../../ascents/own/useOwnTypes'
import { m } from '../../paraglide/messages'
import { RouteListPage } from '../routes/list/RouteListPage'
import { projectsOf } from './order/order'
import { ProjectOrderMenu } from './order/ProjectOrderMenu'
import { useProjectOrder } from './order/useProjectOrder'
import { sessionsLine, TITLES, type ProjectList } from './sections'

/** What each list says without projects, with the icon of an attempt or a send. */
const EMPTY = {
  completed: { description: m.profile_noCompletedProjectsBody, icon: 'check', title: m.profile_noCompletedProjects },
  open: { description: m.profile_noOpenProjectsBody, icon: 'circle-dashed', title: m.profile_noOpenProjects },
} as const

/** The page with all of the signed-in person's open or completed projects. */
export function ProjectListPage({ list }: { list: ProjectList }) {
  const { days, derived, retry, whole } = useLogbook()
  const [order, setOrder] = useProjectOrder()
  // By hand, as the compiler does not hold it.
  // Nothing of a logbook that is not whole is read: with a part of it, a route that was sent still looks like an open project.
  const projects = useMemo(() => projectsOf(whole ? days : [], order)[list], [days, list, order, whole])
  const { description, icon, title } = EMPTY[list]
  return (
    <RouteListPage
      control={<ProjectOrderMenu onChange={setOrder} testID={`${list}ProjectsOrder`} value={order} />}
      detailOf={sessionsLine(projects)}
      empty={{ description: description(), icon, title: title() }}
      ids={projects.map(({ routeFk }) => routeFk)}
      retry={retry}
      state={derived(projects.length)}
      title={TITLES[list]()}
      types={useOwnTypes()}
    />
  )
}
