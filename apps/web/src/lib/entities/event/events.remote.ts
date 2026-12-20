// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { authedQuery } from '$lib/infra/remote/access/authed.server'
import { userContributionCount as body } from '../feed/event/emit/event.server'
import { contributorSchema } from '../feed/event/model/dto'

/** How many guidebook contributions a user has, counted under the viewer's row-level security. */
export const userContributionCount = authedQuery(contributorSchema, body)
