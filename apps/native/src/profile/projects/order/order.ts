import type { AscentDay } from '@grnyte/shared/entities/logbook/ascent/days'
import { deriveProjects, type ProjectRoute } from '@grnyte/shared/entities/logbook/ascent/summary/projects'
import { ascentStatusByRoute } from '@grnyte/shared/entities/logbook/ascent/summary/status'
import type { LogbookAscent } from '../../../ascents/logbook/ascent'
import { countedOf } from '../../../ascents/logbook/logbook'
import { m } from '../../../paraglide/messages'

/** What the projects are ordered by, with the words of the choice. */
export const ORDERS = { recent: m.profile_sortRecent, sessions: m.profile_sortSessions }
export type ProjectOrder = keyof typeof ORDERS

const byRecency = (a: ProjectRoute, b: ProjectRoute) => b.lastSession - a.lastSession
const bySessions = (a: ProjectRoute, b: ProjectRoute) => b.sessions - a.sessions || byRecency(a, b)

/** A list of projects in the order chosen, as the web profile sorts it. */
export const sortProjects = (list: readonly ProjectRoute[], order: ProjectOrder): ProjectRoute[] =>
  [...list].sort(order === 'sessions' ? bySessions : byRecency)

/** A climber's open and completed projects from the days of their logbook, each in the order chosen. */
export function projectsOf(days: readonly AscentDay<LogbookAscent>[], order: ProjectOrder) {
  const { completed, open } = deriveProjects(countedOf(days))
  return { completed: sortProjects(completed, order), open: sortProjects(open, order) }
}

/** How the climber of these days did on each route: what their project lists show as `type`, not the reader's. */
export const typesOf = (days: readonly AscentDay<LogbookAscent>[]) => ascentStatusByRoute(countedOf(days))
