/** What a file hangs off. Route beats ascent beats block beats area, and at most one is ever set. */
export type FileParent = { id: number; type: 'area' | 'ascent' | 'block' | 'route' }

export function fileParent(file: {
  areaFk?: null | number
  ascentFk?: null | number
  blockFk?: null | number
  routeFk?: null | number
}): FileParent | undefined {
  if (file.routeFk != null) return { id: file.routeFk, type: 'route' }
  if (file.ascentFk != null) return { id: file.ascentFk, type: 'ascent' }
  if (file.blockFk != null) return { id: file.blockFk, type: 'block' }
  if (file.areaFk != null) return { id: file.areaFk, type: 'area' }
  return undefined
}
