import { useStatus } from '@powersync/react'
import { useContext } from 'react'
import { answerOf } from '../../markdown/names/references'
import { SignedInContext } from '../../sync/collections'

/** Whether a topo missing from the device is gone: the guidebook has synced since the app opened, or cannot. */
export function useSettled() {
  const openedAt = useContext(SignedInContext)?.openedAt ?? Infinity
  return answerOf(useStatus(), 'routes', openedAt) !== 'arriving'
}
