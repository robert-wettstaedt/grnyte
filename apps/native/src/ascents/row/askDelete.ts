import type { AbstractPowerSyncDatabase } from '@powersync/common'
import { m } from '../../paraglide/messages'
import { confirm } from '../../ui/confirm/confirm'
import { toaster } from '../../ui/toast/toaster'
import type { Ascent } from '../ascent'
import { deleteAscent } from '../deleteAscent'
import { climberName } from './spoken'

type Asked = {
  account: string
  ascent: Pick<Ascent, 'climber' | 'uuid'>
  /** Whether it is the reader's own: else the question names the climber. */
  own: boolean
  /** The route's name. */
  route: string | undefined
}

/** Asks, deletes the ascent on the device and says so. A refusal that comes later has its own notice. */
export async function askDelete(db: AbstractPowerSyncDatabase, { account, ascent, own, route }: Asked) {
  const answer = await confirm({
    action: m.common_delete(),
    destructive: true,
    message: m.ascents_deleteConfirm({
      climber: climberName(ascent) ?? m.profile_unknown(),
      name: route || m.common_unnamed(),
      owner: own ? 'self' : 'other',
    }),
    title: m.ascents_delete(),
  })
  if (answer == null) return
  try {
    await deleteAscent(db, { account, uuid: ascent.uuid })
  } catch (cause) {
    console.error('[ascents] not deleted', cause)
    toaster.create({ title: m.error_generic_title(), type: 'error' })
    return
  }
  toaster.create({ title: m.ascents_deleted(), type: 'info' })
}
