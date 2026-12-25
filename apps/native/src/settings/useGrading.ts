import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { useGrades } from '../markdown/names/grades'
import { useGradeScale } from './useGradeScale'

/** What a choice of grades needs: all of them, low to high, and the signed-in person's scale. */
export function useGrading(): { grades: Grade[]; scale: GradingScale } {
  const grades = useGrades().map(({ FB, id, V }) => ({ FB: FB ?? undefined, id, V: V ?? undefined }))
  return { grades, scale: useGradeScale() ?? 'FB' }
}
