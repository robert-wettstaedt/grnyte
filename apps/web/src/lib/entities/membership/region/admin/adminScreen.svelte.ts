import { page } from '$app/state'
import { entityHref } from '$lib/entities/ref/href'
import { m } from '$lib/paraglide/messages'
import { getGlobalState } from '$lib/ui/context/global.svelte'
import { canEditRegion } from '@grnyte/shared/entities/membership/region/permissions'
import { canModerate } from '@grnyte/shared/entities/moderation/moderation/permissions'
import type { RegionDetail } from '../model/dto'

/** `Form`'s `denied` on a region settings screen, leading back to the region. */
export const regionDenied = (regionId: number, description: string, title: string = m.form_noPermissionTitle()) => ({
  description,
  primaryAction: { href: entityHref('regions', regionId), label: m.regions_viewRegion() },
  title,
  type: 'generic' as const,
})

export function ownerOnlyDenied(region: RegionDetail | undefined, userId: number | undefined) {
  if (region == null || region.owner.id === userId) return undefined
  return regionDenied(region.id, m.regions_ownerOnly())
}

/**
 * A region settings screen's id, admin gate and membership, as getters because one route serves
 * every region. The gate only catches a typed URL; the server refuses the write anyway.
 */
export function regionAdminScreen() {
  const global = getGlobalState()
  const regionId = $derived(Number(page.params.regionId))
  const isAdmin = $derived(canEditRegion(global.userRegions, regionId))
  const isModerator = $derived(canModerate(global.userRegions, regionId))
  const membership = $derived(global.userRegions.find((region) => region.regionFk === regionId))
  return {
    get isAdmin() {
      return isAdmin
    },
    get isModerator() {
      return isModerator
    },
    get membership() {
      return membership
    },
    get regionId() {
      return regionId
    },
  }
}
