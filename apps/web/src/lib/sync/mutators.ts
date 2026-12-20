import { areasMutatorDefs } from '$lib/entities/area/mutators'
import { ascentsMutatorDefs } from '$lib/entities/ascent/mutators'
import { blocksMutatorDefs } from '$lib/entities/block/mutators'
import { favoritesMutatorDefs } from '$lib/entities/favorite/mutators'
import { feedbackMutatorDefs } from '$lib/entities/feedback/mutators'
import { filesMutatorDefs } from '$lib/entities/file/mutators'
import { moderationMutatorDefs } from '$lib/entities/moderation/mutators'
import { notificationsMutatorDefs } from '$lib/entities/notification/mutators'
import { reactionsMutatorDefs } from '$lib/entities/reaction/mutators'
import { regionsMutatorDefs } from '$lib/entities/region/mutators'
import { reportsMutatorDefs } from '$lib/entities/report/mutators'
import { routesMutatorDefs } from '$lib/entities/route/mutators'
import { toposMutatorDefs } from '$lib/entities/topo/mutators'
import { usersMutatorDefs } from '$lib/entities/user/mutators'
import { defineMutators } from '@rocicorp/zero'

/** The client half of every mutator: its name and argument schema only; `write()` posts them, and a queued
 *  write's optimistic row comes from `powersync/queueable.ts`. `mutators.server.ts` holds the writes. */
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
  ...routesMutatorDefs,
  ...moderationMutatorDefs,
  ...reportsMutatorDefs,
})
