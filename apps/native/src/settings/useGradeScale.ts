import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { useQuery } from '@powersync/react'
import { useSignedIn } from '../sync/collections'

/** The signed-in person's grade scale, `undefined` until it is read from the device. Font where none is stored. */
export function useGradeScale(): GradingScale | undefined {
  const { account } = useSignedIn()
  const { data, isLoading } = useQuery<{ grading_scale: GradingScale | null }>(
    'select grading_scale from user_settings where auth_user_fk = ?',
    [account],
  )
  return isLoading ? undefined : (data[0]?.grading_scale ?? 'FB')
}
