// Below SECTOR_ZOOM only the (outer) area shapes show, so the far view isn't cluttered with
// every sector; from SECTOR_ZOOM the sector shapes take over (a crowded region's from LATE_SECTOR_ZOOM).
export const SECTOR_ZOOM = 11
export const LATE_SECTOR_ZOOM = 13
export const BLOCK_ZOOM = 14
/** More far-view shapes than this in one region, and it draws its top level instead. */
export const CROWDED_TIER = 30
export const BLOCK_LABEL_ZOOM = 15
/** The scale one entity's own marker is framed at, as a floor rather than a target. */
export const ENTITY_FOCUS_ZOOM = 16
