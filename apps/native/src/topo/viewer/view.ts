import { orderRoutesByTopo } from '@grnyte/shared/topo/order'
import type { BlockTopos, Topo, TopoLine } from '../data/topoQuery'

/** A route of the topo, once for all its lines. `id` is the route's. */
export type ListedRoute = TopoLine & { number: number }

/** What the viewer shows of a block's topos for `topoId`. Routes are numbered as their lines read from left to right. */
export function viewOf(found: BlockTopos | null | undefined, topoId: number) {
  const topos = found?.topos ?? []
  const index = topos.findIndex(({ id }) => id === topoId)
  const topo: Topo | undefined = topos[index]
  const stored = topo?.lines ?? []
  const routes: ListedRoute[] = orderRoutesByTopo(
    // By id first: lines that start at one place are numbered in that order, as on the web.
    [...new Map(stored.map((line) => [line.routeId, { ...line, id: line.routeId }])).values()].sort(
      (a, b) => a.id - b.id,
    ),
    [{ lines: stored }],
  ).map((route, at) => ({ ...route, number: at + 1 }))
  const numbers = new Map(routes.map(({ id, number }) => [id, number]))
  return {
    aspect: topo?.width && topo.height ? topo.width / topo.height : undefined,
    /** A topo without a line. */
    empty: topo != null && routes.length === 0,
    /** The block's name, once it is read: empty for one that is not there. */
    facts: found === undefined ? undefined : (found?.block ?? ''),
    lines: stored.map((line) => ({ ...line, number: numbers.get(line.routeId) })),
    /** While it is read, and for a topo that is there: one that is not has nothing to list. */
    listed: found === undefined || topo != null,
    /** Among the block's topos. None for a topo that is not there. */
    position: topo == null ? undefined : { position: index + 1, total: topos.length },
    routes,
    topo,
    topos,
  }
}

/** The line a route's row stands for: its first on the topo. */
export const lineOf = (lines: Pick<TopoLine, 'id' | 'routeId'>[], routeId: number | undefined) =>
  lines.find((line) => line.routeId === routeId)?.id

export const routeOf = (lines: Pick<TopoLine, 'id' | 'routeId'>[], lineId: number | undefined) =>
  lines.find((line) => line.id === lineId)?.routeId

/** What is marked after a press on a route's row: its line, or nothing when one of its lines was marked. */
export const pressed = (lines: Pick<TopoLine, 'id' | 'routeId'>[], routeId: number, marked: number | undefined) =>
  routeOf(lines, marked) === routeId ? undefined : lineOf(lines, routeId)

/** What the person chose since the page opened: nothing yet, or a line, or none. */
export type Choice = undefined | { line: number | undefined }

/** The marked line: the choice while that line is still drawn, and before any choice the route the page opened for. */
export function markedOf(lines: Pick<TopoLine, 'id' | 'routeId'>[], route: number | undefined, choice: Choice) {
  if (choice == null) return lineOf(lines, route)
  return lines.some(({ id }) => id === choice.line) ? choice.line : undefined
}
