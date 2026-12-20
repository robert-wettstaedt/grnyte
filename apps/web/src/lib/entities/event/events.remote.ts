import * as z from '$lib/components/forms/zod'
import { authedQuery } from '$lib/infra/remote/authed.server'
import { userContributionCount as body } from './event.server'

/** How many guidebook contributions a user has, counted under the viewer's row-level security. */
export const userContributionCount = authedQuery(z.number(), body)
