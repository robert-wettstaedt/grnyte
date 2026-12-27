/**
 * The most complete drawing of a route: of the topos that show it, the one whose line has the most points. `undefined`
 * also while the topos are still syncing, so it does not tell that a route is drawn nowhere.
 */
export function bestTopo<View extends { lines: { points: readonly unknown[]; routeId: number }[] }>(
  views: readonly View[],
  routeId: number,
): undefined | { line: View['lines'][number]; view: View } {
  let best: undefined | { line: View['lines'][number]; view: View }
  for (const view of views) {
    const line = view.lines.find((candidate) => candidate.routeId === routeId)
    if (line != null && (best == null || line.points.length > best.line.points.length)) best = { line, view }
  }
  return best
}
