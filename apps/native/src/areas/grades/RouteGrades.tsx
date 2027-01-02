import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { m } from '../../paraglide/messages'
import { ChartSection } from '../../route/chart/ChartSection'
import { columnsOf } from '../../route/chart/columns'
import { SectionCount } from '../../route/section/SectionCount'

interface Props {
  /** Routes per grade id. */
  countByGrade: ReadonlyMap<number, number>
  /** Low to high. */
  grades: Grade[]
  /** The grades or the scale are still on their way. */
  loading?: boolean
  /** All routes, those without a grade included. */
  routeCount: number
  scale: GradingScale
}

/** The routes of a place per grade, and how many of them have one. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the RouteGrades stories
export function RouteGrades({ countByGrade, grades, loading = false, routeCount, scale }: Props) {
  const graded = [...countByGrade.values()].reduce((sum, count) => sum + count, 0)
  const ungraded = routeCount - graded
  return (
    <ChartSection
      after={ungraded > 0 && <SectionCount>{m.areas_ungradedCount({ count: ungraded })}</SectionCount>}
      all={graded}
      columns={columnsOf(grades, scale, countByGrade)}
      loading={loading}
      note={routeCount === 0 ? { title: m.areas_noRoutes() } : undefined}
      title={m.areas_grades()}
      words={words}
    />
  )
}

const words = (count: number, chosen: boolean) =>
  chosen ? m.routes_routesCount({ count }) : m.areas_gradedCount({ count })
