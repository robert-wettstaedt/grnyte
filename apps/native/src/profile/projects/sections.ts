import type { ProjectRoute } from '@grnyte/shared/entities/logbook/ascent/summary/projects'
import { m } from '../../paraglide/messages'
import type { RouteRow } from '../routes/routes'

/** The lists of projects, in the order of their sections. */
const LISTS = ['open', 'completed'] as const
export type ProjectList = (typeof LISTS)[number]

/** Of a list's section and of its page. */
export const TITLES = { completed: m.profile_completedProjects, open: m.profile_openProjects }

/** What a section shows: its projects in their order, and the rows of the first of them. */
export interface Shown {
  projects: readonly ProjectRoute[]
  rows: readonly RouteRow[]
}

/** What a section keeps showing while the next routes are read: a row stays with its project, so it never loses its
 *  sessions. Without a row to keep, the next ones come at once and load in view. */
export const heldOf = (held: Shown | undefined, next: Shown, settled: boolean): Shown =>
  settled || held == null || held.rows.length === 0 ? next : held

/** The sections that show. None without a project, and none whose routes could not be read or are all gone once
 *  their read has ended (`settled`): a title over nothing says nothing. */
export const sectionsOf = (lists: Record<ProjectList, Shown & { settled: boolean }>): ProjectList[] =>
  LISTS.filter((list) => lists[list].projects.length > 0 && !(lists[list].settled && lists[list].rows.length === 0))

/** The second line of a project's row: "3 sessions". */
export function sessionsLine(projects: readonly ProjectRoute[]) {
  const sessions = new Map(projects.map((project) => [project.routeFk, project.sessions]))
  return ({ id }: { id: number }) => {
    const count = sessions.get(id)
    return count == null ? '' : m.profile_sessionsCount({ count })
  }
}
