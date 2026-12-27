import { useStatus } from '@powersync/react'
import { useContext } from 'react'
import { SignedInContext } from '../../sync/collections'
import { answerOf } from '../../sync/read/answer'

/** Whether a topo missing from the device is gone: the guidebook has synced since the app opened, or cannot. */
export function useSettled() {
  const openedAt = useContext(SignedInContext)?.openedAt ?? Infinity
  return answerOf(useStatus(), ['guidebook'], openedAt) !== 'arriving'
}
