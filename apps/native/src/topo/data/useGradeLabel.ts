import { gradeLabel, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { useQuery } from '@powersync/react'
import { useGrades } from '../../markdown/names/grades'
import { useSignedIn } from '../../sync/collections'

/** A grade in the reader's scale, as every route row writes it. */
export function useGradeLabel(): (gradeFk: number | undefined) => string {
  const { account } = useSignedIn()
  const scale =
    useQuery<{ grading_scale: GradingScale | null }>('select grading_scale from user_settings where auth_user_fk = ?', [
      account,
    ]).data[0]?.grading_scale ?? 'FB'
  const grades = useGrades().map(({ FB, id, V }) => ({ FB: FB ?? undefined, id, V: V ?? undefined }))
  return (gradeFk) => gradeLabel(grades, scale, gradeFk)
}
