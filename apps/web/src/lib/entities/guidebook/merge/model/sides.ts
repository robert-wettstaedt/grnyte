import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
import type { RouteDetail } from '$lib/entities/guidebook/route/model/dto'
import type { MergeSide } from '@grnyte/shared/entities/guidebook/merge/sides'

export const crumbs = (row: { areas: { name: string }[] }) => row.areas.map((ancestor) => ancestor.name)

export const areaSide = (area: AreaDetail): MergeSide => ({
  crumbs: crumbs(area),
  fields: { description: area.description, name: area.rawName },
  id: area.id,
  name: area.name,
  parentId: area.parentFk ?? null,
  regionFk: area.regionFk,
  uuid: area.uuid,
})

export const blockSide = (block: BlockDetail): MergeSide => ({
  crumbs: crumbs(block),
  fields: { description: block.description, geolocationFk: block.geolocation?.id ?? null, name: block.rawName },
  geolocation: block.geolocation,
  id: block.id,
  name: block.name,
  parentId: block.areaFk,
  regionFk: block.regionFk,
  uuid: block.uuid,
})

/** The set grade, never the community one, and no rating as null rather than 0 stars. */
export const routeSide = (route: RouteDetail): MergeSide => ({
  crumbs: [route.areaName, route.blockName].filter((crumb) => crumb != null),
  fields: {
    description: route.description,
    firstAscentYear: route.firstAscentYear ?? null,
    gradeFk: route.rawGradeFk ?? null,
    name: route.rawName,
    rating: route.rawRating === 0 ? null : route.rawRating,
  },
  id: route.id,
  name: route.name,
  parentId: route.blockFk,
  regionFk: route.regionFk,
  uuid: route.uuid,
})
