import {
  AREA_ZOOMS,
  CROWDED_MIXED_ZOOMS,
  CROWDED_SECTOR_ZOOMS,
  CROWDED_TOP_AND_USUAL_ZOOMS,
  CROWDED_TOP_ZOOMS,
  CROWDED_USUAL_ZOOMS,
  ROOT_SECTOR_ZOOMS,
  SECTOR_ZOOMS,
  type Zooms,
} from '#map/markers/fade'
import { CROWDED_TIER } from '#map/tiers'

export interface TreeArea {
  id: number
  parentFk?: null | number
  type: null | string
}

export interface TreeBlock<A extends TreeArea> {
  /** Outermost first. A block loads one parent of its sector, not the whole way to the root. */
  areas: A[]
  id: number
}

// The area above the block's sector, else its outermost ancestor, or a sector at a region's root would draw nowhere
// below SECTOR_ZOOM.
const usualOf = <A extends TreeArea>({ areas }: TreeBlock<A>): A | undefined =>
  areas.find(({ type }) => type === 'area') ?? areas[0]

/** Every area and sector on the map with the blocks it stands for and when it draws. `tops` are the regions'
 *  `crowdedTops`. */
export function areaShapes<A extends TreeArea, B extends TreeBlock<A>>(
  blocks: B[],
  tops: Map<number, A>,
): { area: A; blocks: B[]; zooms: Zooms }[] {
  const grouped = new Map<number, { area: A; blocks: B[]; zooms: Zooms }>()
  for (const block of blocks) {
    for (const [area, zooms] of shapesOver(block, tops.get(block.id))) {
      if (area == null) continue
      const group = grouped.get(area.id)
      if (group == null) grouped.set(area.id, { area, blocks: [block], zooms })
      else {
        group.blocks.push(block)
        // The top level of some blocks and the usual area of others: it stays until the later handover.
        if (group.zooms !== zooms) group.zooms = CROWDED_MIXED_ZOOMS
      }
    }
  }
  return [...grouped.values()]
}

/** For a region with too many areas to show at once, each block's area (by block id) at the first level of the tree
 *  that holds more than one. Empty for any other region. */
export function crowdedTops<A extends TreeArea>(region: TreeBlock<A>[], areaById: Map<number, A>): Map<number, A> {
  const usual = new Set(region.map((block) => usualOf(block)?.id)).size
  if (usual <= CROWDED_TIER) return new Map()
  const chains = region.map((block) => chainOf(block, areaById))
  const at = (chain: A[], depth: number): A | undefined => chain[Math.min(depth, chain.length - 1)]
  let depth = 0
  while (
    new Set(chains.map((chain) => at(chain, depth)?.id)).size <= 1 &&
    chains.some((chain) => chain.length > depth + 1)
  ) {
    depth++
  }
  const picks = region.map((block, i) => [block.id, at(chains[i], depth) ?? usualOf(block)] as const)
  if (new Set(picks.map(([, area]) => area?.id)).size >= usual) return new Map()
  return new Map(picks.filter((pick): pick is readonly [number, A] => pick[1] != null))
}

/** The areas over the block from the root down, without its sector. */
function chainOf<A extends TreeArea>(block: TreeBlock<A>, areaById: Map<number, A>): A[] {
  const chain: A[] = []
  const seen = new Set<number>()
  let current = areaById.get(block.areas.at(-1)?.id ?? -1)
  while (current != null && !seen.has(current.id)) {
    seen.add(current.id)
    if (current.type !== 'sector') chain.unshift(current)
    current = current.parentFk == null ? undefined : areaById.get(current.parentFk)
  }
  return chain
}

/** The areas and sectors that stand for one block, each with when it draws. */
function shapesOver<A extends TreeArea>(block: TreeBlock<A>, top?: A): [A | undefined, Zooms][] {
  const usual = usualOf(block)
  const sector = block.areas.find(({ type }) => type === 'sector')
  if (usual != null && usual.id === sector?.id) return [[sector, ROOT_SECTOR_ZOOMS]]
  if (top == null) {
    return [
      [usual, AREA_ZOOMS],
      [sector, SECTOR_ZOOMS],
    ]
  }
  if (top.id === usual?.id) {
    return [
      [top, CROWDED_TOP_AND_USUAL_ZOOMS],
      [sector, CROWDED_SECTOR_ZOOMS],
    ]
  }
  return [
    [top, CROWDED_TOP_ZOOMS],
    [usual, CROWDED_USUAL_ZOOMS],
    [sector, CROWDED_SECTOR_ZOOMS],
  ]
}
