import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { GradeOf } from '../settings/useGradeOf'

/** Grades that have arrived: a label for each id, and the dash for a route without one. */
export const gradesOf =
  (labels: Readonly<Record<number, string>>): GradeOf =>
  (gradeFk) =>
    gradeFk == null ? DASH : labels[gradeFk]
