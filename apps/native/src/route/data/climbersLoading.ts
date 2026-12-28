import type { GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import type { ListState } from '../../ascents/list/filter'

/** Whether a route's ascents and votes still wait. Without the scale a grade would show in Font first, without grades no vote would count. */
export const climbersLoading = (state: ListState, scale: GradingScale | undefined, grades: readonly unknown[]) =>
  state === 'loading' || scale == null || (state === 'rows' && grades.length === 0)
