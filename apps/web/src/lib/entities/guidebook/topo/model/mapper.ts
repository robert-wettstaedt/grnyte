import { toDisplayName } from '$lib/entities/ref/displayName'
import { queries } from '$lib/sync/zero/query/queries'
import type { QueryRow } from '$lib/sync/zero/types'
import { convertPathToPoints, type TopoPoint } from '@grnyte/shared/topo/path'
import type { TopoLine, TopoView } from './dto'

/**
 * The row `toTopoViews` maps: derived from the query's own `.related(...)` chain (topos →
 * routes + file, plus the block's own routes) so the mapper's input can never drift from
 * the query that feeds it.
 *
 * Taken off `blockTopos` rather than `block`, because it is the narrower of the two: a
 * `queries.block` row satisfies it with room to spare, while pinning to `block` would make
 * every other caller fetch that query's extra relations to typecheck.
 */
type BlockRow = QueryRow<typeof queries.blockTopos>

/**
 * Find which topo to show for a single route. A route can be drawn on several
 * topos; pick the one where its line has the most points (the most complete
 * drawing), falling back to the first match.
 *
 * KNOWN, not fixed: on a partial Zero snapshot a drawn route looks undrawn, so this returns
 * nothing. The topo editor no longer asks this early, but the next caller will be misled.
 */
/**
 * From a route's own `topoRoutes` rows, pick the most complete drawn line and its
 * image: the thumbnail a route row shows. Mirrors {@link selectTopoForRoute}'s
 * "most points wins", but reads straight off the route (no block context needed).
 */
export function routeTopoThumb(
  topoRoutes: readonly {
    path: null | string
    topo?: null | { file?: null | { height?: null | number; path: null | string; width?: null | number } }
  }[],
): undefined | { imageHeight?: number; imagePath: string; imageWidth?: number; points: TopoPoint[] } {
  let best: undefined | { imageHeight?: number; imagePath: string; imageWidth?: number; points: TopoPoint[] }
  for (const tr of topoRoutes) {
    const imagePath = tr.topo?.file?.path
    if (tr.path == null || tr.path.trim() === '' || imagePath == null) {
      continue
    }
    const points = convertPathToPoints(tr.path)
    if (points.length > 0 && (best == null || points.length > best.points.length)) {
      const file = tr.topo?.file
      best = { imageHeight: file?.height ?? undefined, imagePath, imageWidth: file?.width ?? undefined, points }
    }
  }
  return best
}

export function selectTopoForRoute(views: TopoView[], routeId: number): undefined | { line: TopoLine; view: TopoView } {
  let best: undefined | { line: TopoLine; view: TopoView }

  for (const view of views) {
    const line = view.lines.find((candidate) => candidate.routeId === routeId)
    if (line != null && (best == null || line.points.length > best.line.points.length)) {
      best = { line, view }
    }
  }

  return best
}

export function toTopoViews(block: Pick<BlockRow, 'routes' | 'topos'>): TopoView[] {
  const routesById = new Map((block.routes ?? []).map((route) => [route.id, route]))

  return (block.topos ?? []).flatMap((topo) => {
    const imagePath = topo.file?.path
    if (imagePath == null) {
      return []
    }

    return [
      {
        createdBy: topo.file?.createdBy ?? undefined,
        id: topo.id,
        imageHeight: topo.file?.height ?? undefined,
        imagePath,
        imageWidth: topo.file?.width ?? undefined,
        lines: (topo.routes ?? [])
          // `routesById` holds only the block's live routes (the query filters deletedAt), so a
          // row whose route is missing here belongs to a soft-deleted route: drop it, or it
          // renders as a nameless grey ghost line that survives "Delete route everywhere".
          .filter((tr) => tr.routeFk != null && tr.path != null && tr.path.trim() !== '' && routesById.has(tr.routeFk))
          .map((tr): TopoLine => {
            const route = routesById.get(tr.routeFk!)
            return {
              gradeFk: route?.userGradeFk ?? undefined,
              id: tr.id,
              name: toDisplayName(route?.name ?? ''),
              path: tr.path!,
              points: convertPathToPoints(tr.path!),
              routeId: tr.routeFk!,
              topType: tr.topType,
            }
          })
          .filter((line) => line.points.length > 0),
        pending: (topo as { pending?: boolean | null }).pending === true,
      },
    ]
  })
}
