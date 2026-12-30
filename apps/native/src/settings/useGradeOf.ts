import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
import { useGrades } from '../markdown/names/grades'
import { useGradeScale } from './useGradeScale'

/** A route's grade as it reads in the reader's scale, a dash without one, and `undefined` until the grades have arrived. */
export type GradeOf = (gradeFk: null | number | undefined) => string | undefined

/** In the signed-in person's scale. It waits for both: before, every label would be a dash. */
export function useGradeOf(): GradeOf {
  const grades = useGrades()
  const scale = useGradeScale()
  return (gradeFk) => (scale == null || grades.length === 0 ? undefined : gradeLabel(grades, scale, gradeFk))
}
