import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import { m } from '../paraglide/messages'

/** A route's grade as a screen reader says it: in words where the badge has a dash. */
export const gradeWords = (grade: string | undefined) => (grade === DASH ? m.routes_form_gradeNone() : grade)
