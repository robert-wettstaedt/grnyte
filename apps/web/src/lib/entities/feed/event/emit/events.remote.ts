import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { contributorSchema } from '../model/dto'
import { userContributionCount as body } from './event.server'

/** How many guidebook contributions a user has, counted under the viewer's row-level security. */
export const userContributionCount = authedQuery(contributorSchema, body)
