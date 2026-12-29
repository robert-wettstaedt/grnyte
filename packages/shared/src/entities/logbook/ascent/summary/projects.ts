import type { StatusAscent } from '#entities/logbook/ascent/summary/status'

/** The fields a project is derived from. A feed card's claim and a profile count with this one rule, or they disagree. */
export interface ProjectAscent extends StatusAscent {
  dateTime: number | undefined
}

export interface ProjectRoute {
  /** Recency sort key (epoch millis): the last attempt for open projects, the
   *  first send for completed ones (when it was completed). */
  lastSession: number
  routeFk: number
  /** Days, not rows: every attempt of an open project, of a completed one the run up to and including the first send.
   *  Rows that share a route and a day are a mistake (`CONTEXT.md`, "session"). */
  sessions: number
}

/**
 * A climber's projects, the latest first. `open`: only attempts. `completed`: the run up to and including the first send spans
 * more than two sessions; whatever follows it is a separate event.
 */
export function deriveProjects(ascents: readonly ProjectAscent[]): {
  completed: ProjectRoute[]
  open: ProjectRoute[]
} {
  const open: ProjectRoute[] = []
  const completed: ProjectRoute[] = []

  for (const [routeFk, group] of groupByRoute(ascents)) {
    // Same-day ties keep their order, which decides nothing: both rows are one session.
    const ordered = [...group].sort((a, b) => (a.dateTime ?? 0) - (b.dateTime ?? 0))
    // First non-attempt = the send that ended the projecting run.
    const firstSend = ordered.findIndex((ascent) => ascent.type !== 'attempt')

    if (firstSend === -1) {
      const lastSession = ordered.reduce((max, ascent) => Math.max(max, ascent.dateTime ?? 0), 0)
      open.push({ lastSession, routeFk, sessions: countSessions(ordered) })
    } else {
      // The run, send included.
      const sessions = countSessions(ordered.slice(0, firstSend + 1))

      if (sessions > 2) {
        completed.push({ lastSession: ordered[firstSend].dateTime ?? 0, routeFk, sessions })
      }
    }
  }

  const byRecency = (a: ProjectRoute, b: ProjectRoute): number => b.lastSession - a.lastSession
  open.sort(byRecency)
  completed.sort(byRecency)
  return { completed, open }
}

/** Distinct days, which is what a session is. See `ProjectRoute.sessions`. */
function countSessions(ascents: readonly ProjectAscent[]): number {
  return new Set(ascents.map((ascent) => ascent.dateTime ?? 0)).size
}

function groupByRoute(ascents: readonly ProjectAscent[]): Map<number, ProjectAscent[]> {
  const byRoute = new Map<number, ProjectAscent[]>()
  for (const ascent of ascents) {
    const list = byRoute.get(ascent.routeFk)
    if (list == null) {
      byRoute.set(ascent.routeFk, [ascent])
    } else {
      list.push(ascent)
    }
  }
  return byRoute
}
