import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { useQuery } from '@powersync/react'
import { useSignedIn } from '../../sync/collections'
import { useGrades } from './grades'

/** The grades, low to high, and the scale the reader wants them in. */
export function useGrading(): { grades: Grade[]; scale: GradingScale } {
  const { account } = useSignedIn()
  const own = useQuery<{ grading_scale: GradingScale | null }>(
    'select grading_scale from user_settings where auth_user_fk = ?',
    [account],
  ).data[0]
  return {
    grades: useGrades().map(({ FB, id, V }) => ({ FB: FB ?? undefined, id, V: V ?? undefined })),
    scale: own?.grading_scale ?? 'FB',
  }
}
