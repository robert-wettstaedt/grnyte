import { notificationsServerMutatorDefs } from '$lib/entities/feed/notification/write/mutators.server'
import { reactionsServerMutatorDefs } from '$lib/entities/feed/reaction/write/mutators.server'
import { areasServerMutatorDefs } from '$lib/entities/guidebook/area/write/mutators.server'
import { forecastServerMutatorDefs } from '$lib/entities/guidebook/attributes/forecast/write/mutators.server'
import { blocksServerMutatorDefs } from '$lib/entities/guidebook/block/write/mutators.server'
import { filesServerMutatorDefs } from '$lib/entities/guidebook/file/write/mutators.server'
import { routesServerMutatorDefs } from '$lib/entities/guidebook/route/write/mutators.server'
import { toposServerMutatorDefs } from '$lib/entities/guidebook/topo/write/mutators.server'
import { ascentsServerMutatorDefs } from '$lib/entities/logbook/ascent/write/mutators.server'
import { favoritesServerMutatorDefs } from '$lib/entities/logbook/favorite/write/mutators.server'
import { regionsServerMutatorDefs } from '$lib/entities/membership/region/write/mutators.server'
import { usersServerMutatorDefs } from '$lib/entities/membership/user/write/mutators.server'
import { feedbackServerMutatorDefs } from '$lib/entities/moderation/feedback/write/mutators.server'
import { moderationServerMutatorDefs } from '$lib/entities/moderation/moderation/write/mutators.server'
import { reportsServerMutatorDefs } from '$lib/entities/moderation/report/write/mutators.server'
import { defineMutators } from '@rocicorp/zero'

export const serverMutatorDefs = {
  ...regionsServerMutatorDefs,
  ...feedbackServerMutatorDefs,
  ...usersServerMutatorDefs,
  ...notificationsServerMutatorDefs,
  ...reactionsServerMutatorDefs,
  ...toposServerMutatorDefs,
  ...filesServerMutatorDefs,
  ...ascentsServerMutatorDefs,
  ...areasServerMutatorDefs,
  ...blocksServerMutatorDefs,
  ...favoritesServerMutatorDefs,
  ...forecastServerMutatorDefs,
  ...routesServerMutatorDefs,
  ...moderationServerMutatorDefs,
  ...reportsServerMutatorDefs,
}

// Not merged over the client registry: an unmatched name must fail, not run its client half here.
export const serverMutators = defineMutators(serverMutatorDefs)
