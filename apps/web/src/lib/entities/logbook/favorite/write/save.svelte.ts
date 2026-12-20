import { notifyError } from '$lib/ui/context/toast/toast'
import { isFavorited, saveCount } from '../model/resources.svelte'
import { saveFavorite } from './writes'

export type SaveState = {
  readonly count: number
  readonly pending: boolean
  readonly saved: boolean
  toggle: () => Promise<void>
}

/** Live save state for one entity. A tap is queued, and its entry writes the device row this reads at once. */
export function createSaveState(
  userId: () => number | undefined,
  entityType: () => 'area' | 'block' | 'route',
  entityId: () => number,
): SaveState {
  const favorited = isFavorited(userId, entityType, entityId)
  const count = saveCount(entityType, entityId)

  return {
    // 0 (no badge) until it is whole: your own row alone read as "1".
    get count() {
      return count.phase.kind === 'answered' ? count.data : 0
    },
    get pending() {
      return favorited.phase.kind === 'loading'
    },
    get saved() {
      return favorited.data ?? false
    },
    toggle: async () => {
      const id = userId()
      if (id == null) {
        return
      }
      try {
        await saveFavorite({ entityId: entityId(), entityType: entityType(), saved: !favorited.data, userId: id })
      } catch (cause) {
        notifyError(cause)
      }
    },
  }
}
