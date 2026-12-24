import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
import { useGrades } from '../markdown/names/grades'
import { useGradeScale } from './useGradeScale'

/** A grade in the signed-in person's scale, `undefined` until both are read: every label would be a dash. */
export function useGradeOf(): (gradeFk: number | undefined) => string | undefined {
  const grades = useGrades()
  const scale = useGradeScale()
  return (gradeFk) => (scale == null || grades.length === 0 ? undefined : gradeLabel(grades, scale, gradeFk))
}
