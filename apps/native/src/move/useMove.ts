import { offBlockLinesOnDevice } from '@grnyte/shared/entities/device/offBlockLines'
import { usePowerSync } from '@powersync/react'
import { useRef, useState } from 'react'
import { useStillOpen } from '../forms/useStillOpen'
import { m } from '../paraglide/messages'
import { useSignedIn } from '../sync/collections'
import { confirm } from '../ui/confirm/confirm'
import { toaster } from '../ui/toast/toaster'
import { READ_MOVING } from './device/moving'
import { storeMove } from './device/save'
import { offerUndo } from './offerUndo'
import type { Moving } from './rules'

/** Stores the move and offers its Undo, then calls `onMoved` if the page is still open. Asks first where lines on photos
 *  would be lost. `missing`: what it says when the device has lost what moves. */
export function useMove(moving: Moving | undefined, missing: string, onMoved: () => void) {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const [busy, setBusy] = useState(false)
  const isOpen = useStillOpen()
  /** From the press on, and for good once moved: a second move would take the Undo of the first. */
  const taken = useRef(false)

  // fallow-ignore-next-line complexity -- CRAP only: no component runner; its save has tests, checked on devices
  const move = async (to: { id: null | number; name: string }) => {
    if (moving == null || taken.current) return
    taken.current = true
    let moved = false
    try {
      // By their own ids: a number changes with the upload of a place made on this device.
      const there = await READ_MOVING[moving.kind](db, moving.uuids.join(','), false, true)
      if (there == null) return void toaster.create({ title: missing, type: 'error' })
      // Read once: what the question counts is what the move sends.
      const lines = there.kind === 'route' && to.id != null ? await offBlockLinesOnDevice(db, there.ids, to.id) : []
      const agreed =
        lines.length === 0 ||
        (await confirm({
          action: m.moves_confirm(),
          message: m.moves_topoWarning({ count: lines.length, name: to.name }),
          title: titleOf(there),
        }))
      if (!agreed) return
      setBusy(true)
      offerUndo(await storeMove(db, account, { lines, moving: there, to: to.id }), to.name)
      moved = true
      if (isOpen()) onMoved()
    } catch (cause) {
      console.error('[move] not stored', cause)
      toaster.create({ title: m.error_generic_title(), type: 'error' })
    } finally {
      if (!moved) {
        taken.current = false
        setBusy(false)
      }
    }
  }
  return { busy, move }
}

/** "Move “Slab”", or how many move. */
export const titleOf = ({ ids, name }: Pick<Moving, 'ids' | 'name'>) =>
  name == null ? m.moves_titleMany({ count: ids.length }) : m.moves_titleNamed({ name })
