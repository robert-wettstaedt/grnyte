import { MOVE_UNDO_MS } from '@grnyte/shared/entities/device/moveBack'
import { m } from '../paraglide/messages'
import { notifyUndo, toaster } from '../ui/toast/toaster'
import type { Stored } from './device/save'

/** "Moved to South", with Undo where the move can be taken back. */
export function offerUndo({ release, undo }: Stored, name: string) {
  const message = m.moves_moved({ name })
  if (undo == null) return void toaster.create({ duration: MOVE_UNDO_MS, title: message, type: 'info' })
  notifyUndo({
    duration: MOVE_UNDO_MS,
    message,
    onClose: () => void release().catch((cause: unknown) => console.error('[move] answer kept', cause)),
    onUndo: async () => {
      if ((await undo()) === 'lines-gone') toaster.create({ title: m.moves_undoLinesGone(), type: 'info' })
    },
  })
}
