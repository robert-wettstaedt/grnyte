import { notificationsMutatorDefs } from '$lib/entities/feed/notification/write/mutators'
import { reactionsMutatorDefs } from '$lib/entities/feed/reaction/write/mutators'
import { areasMutatorDefs } from '$lib/entities/guidebook/area/write/mutators'
import { forecastMutatorDefs } from '$lib/entities/guidebook/attributes/forecast/write/mutators'
import { blocksMutatorDefs } from '$lib/entities/guidebook/block/write/mutators'
import { filesMutatorDefs } from '$lib/entities/guidebook/file/write/mutators'
import { routesMutatorDefs } from '$lib/entities/guidebook/route/write/mutators'
import { toposMutatorDefs } from '$lib/entities/guidebook/topo/write/mutators'
import { ascentsMutatorDefs } from '$lib/entities/logbook/ascent/write/mutators'
import { favoritesMutatorDefs } from '$lib/entities/logbook/favorite/write/mutators'
import { regionsMutatorDefs } from '$lib/entities/membership/region/write/mutators'
import { usersMutatorDefs } from '$lib/entities/membership/user/write/mutators'
import { feedbackMutatorDefs } from '$lib/entities/moderation/feedback/write/mutators'
import { moderationMutatorDefs } from '$lib/entities/moderation/moderation/write/mutators'
import { reportsMutatorDefs } from '$lib/entities/moderation/report/write/mutators'
import { defineMutators } from '@rocicorp/zero'

/** The client half of every mutator: its name and argument schema only; `write()` posts them, and a queued
 *  write's optimistic row comes from the shared `queue/queueable.ts`. `mutators.server.ts` holds the writes. */
export const mutators = defineMutators({
  ...regionsMutatorDefs,
  ...feedbackMutatorDefs,
  ...usersMutatorDefs,
  ...notificationsMutatorDefs,
  ...reactionsMutatorDefs,
  ...toposMutatorDefs,
  ...filesMutatorDefs,
  ...ascentsMutatorDefs,
  ...areasMutatorDefs,
  ...blocksMutatorDefs,
  ...favoritesMutatorDefs,
  ...forecastMutatorDefs,
  ...routesMutatorDefs,
  ...moderationMutatorDefs,
  ...reportsMutatorDefs,
})
