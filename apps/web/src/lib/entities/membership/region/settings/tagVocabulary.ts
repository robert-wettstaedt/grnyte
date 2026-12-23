import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import type { RegionMembership } from '../model/dto'

/**
 * Ceiling on a region's vocabulary. Both pickers are flat chip walls with no search, and every tag
 * syncs to every device in the region, so there is a point past which the feature stops being
 * usable rather than slow.
 */
export const MAX_TAGS = 30

/**
 * One tag as the settings form submits it. Short because it renders inside a chip, and comma-free
 * because the map filter encodes a selection as `?tags=a,b` and `parseRouteFilter` splits it back
 * apart. Not `nameSchema`: its minimum of 3 would reject the `SD` default.
 */
export const tagNameSchema = z.string({ error: formError('form_required') }).check(
  z.trim(),
  z.minLength(1, { error: formError('form_required') }),
  z.maxLength(30, { error: formError('form_charsMax', { count: 30 }) }),
  z.refine((value) => !value.includes(','), { error: formError('regions_tagComma') }),
)

/**
 * The tag vocabulary a region's admins have defined, for any caller holding the signed-in user's
 * memberships: `global.userRegions` on the client, `ctx.userRegions` on the server.
 *
 * A region the caller is not a member of has no vocabulary, rather than the defaults. That matters
 * because this doubles as the allowlist on the route write path, and a not-found branch returning
 * the defaults would hand a non-member seven writable tags.
 */
export function regionTags(userRegions: RegionMembership[], regionFk: number): string[] {
  const membership = userRegions.find((region) => region.regionFk === regionFk)
  return membership == null ? [] : membership.settings.tags
}
