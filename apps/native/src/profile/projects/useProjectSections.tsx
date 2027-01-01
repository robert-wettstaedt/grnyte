import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'
import type { ProjectRoute } from '@grnyte/shared/entities/logbook/ascent/summary/projects'
import { useMemo, useState } from 'react'
import type { LogbookAscent } from '../../ascents/logbook/ascent'
import { useOwnTypes } from '../../ascents/own/useOwnTypes'
import { m } from '../../paraglide/messages'
import { useGradeOf } from '../../settings/useGradeOf'
import { SHOWN } from '../routes/RouteCard'
import { useRouteRows } from '../routes/useRouteRows'
import { projectsOf } from './order'
import { ProjectSection } from './ProjectSection'
import { heldOf, sectionsOf, sessionsLine, type ProjectList, type Shown } from './sections'
import { useProjectOrder } from './useProjectOrder'

const TITLES = { completed: m.profile_completedProjects, open: m.profile_openProjects }

interface Options {
  days: readonly AscentDay<LogbookAscent>[]
  /** Opens the page with all projects of a list. */
  onAll: (list: ProjectList) => void
  /** Opens a route. */
  onOpen: (id: number) => void
  /** Every ascent is among the days. */
  whole: boolean
}

/** The sections "Open projects" and "Completed projects" of a climber's profile, as far as they show. */
export function useProjectSections({ days, onAll, onOpen, whole }: Options) {
  const [order, setOrder] = useProjectOrder()
  const gradeOf = useGradeOf()
  const types = useOwnTypes()
  // By hand, as the compiler does not hold it.
  // Nothing of a logbook that is not whole is read or held: a send that arrives late moves a route.
  const projects = useMemo(() => projectsOf(whole ? days : [], order), [days, order, whole])
  const shown = { completed: useShown(projects.completed), open: useShown(projects.open) }
  return sectionsOf(shown).map((list) => ({
    element: (
      <ProjectSection
        count={shown[list].projects.length}
        detailOf={sessionsLine(shown[list].projects)}
        gradeOf={gradeOf}
        loading={!shown[list].settled}
        onAll={() => onAll(list)}
        onOpen={onOpen}
        onOrder={setOrder}
        order={order}
        routes={shown[list].rows}
        testID={`${list}Projects`}
        title={TITLES[list]()}
        types={types}
      />
    ),
    key: list,
  }))
}

/** What a list shows: the rows of its first projects, kept until the next ones are read. */
function useShown(projects: readonly ProjectRoute[]) {
  const { rows, settled } = useRouteRows(projects.slice(0, SHOWN).map(({ routeFk }) => routeFk))
  const [held, setHeld] = useState<Shown>()
  const shown = heldOf(held, { projects, rows }, settled)
  if (shown.projects !== held?.projects || shown.rows !== held.rows) setHeld(shown)
  return { ...shown, settled }
}
