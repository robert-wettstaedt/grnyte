import { mutators } from '$lib/sync/mutators'
import { write } from '$lib/sync/write'
import type { RemovableKind } from '../model/dto'

export const undoRemoval = (kind: RemovableKind, id: string, decisionId?: number) =>
  write(mutators.moderation.undoRemoval({ decisionId, id, kind }))
