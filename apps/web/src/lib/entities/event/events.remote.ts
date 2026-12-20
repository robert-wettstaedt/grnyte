import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { userContributionCount as body } from '../feed/event/emit/event.server'
import { contributorSchema } from '../feed/event/model/dto'

/** How many guidebook contributions a user has, counted under the viewer's row-level security. */
export const userContributionCount = authedQuery(contributorSchema, body)
