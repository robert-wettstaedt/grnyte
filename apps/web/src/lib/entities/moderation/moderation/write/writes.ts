import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { RemovableKind } from '../model/dto'

export const undoRemoval = (kind: RemovableKind, id: string, decisionId?: number) =>
  write(mutators.moderation.undoRemoval({ decisionId, id, kind }))
