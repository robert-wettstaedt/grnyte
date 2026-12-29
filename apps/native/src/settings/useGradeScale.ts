import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { usePowerSync } from '@powersync/react'
import { useSyncExternalStore } from 'react'
import { watchOnce } from '../markdown/names/watchOnce'
import { useSignedIn } from '../sync/collections'

/** The signed-in person's grade scale, `undefined` until it is read from the device. Font where none is stored. */
export function useGradeScale(): GradingScale | undefined {
  const { account } = useSignedIn()
  const watch = watchOnce<{ grading_scale: GradingScale | null }>(
    usePowerSync(),
    'select grading_scale from user_settings where auth_user_fk = ?',
    [account],
  )
  return useSyncExternalStore(
    (changed) => watch.registerListener({ onStateChange: changed }),
    () => (watch.state.isLoading ? undefined : (watch.state.data[0]?.grading_scale ?? 'FB')),
  )
}
