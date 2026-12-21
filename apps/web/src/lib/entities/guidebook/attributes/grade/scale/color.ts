import type { GradeBand } from '@grnyte/shared/theme/colors'

/** CSS custom-property reference for a band's colour, or the ungraded neutral. */
export const gradeVar = (band: GradeBand | undefined): string =>
  band == null ? 'var(--grade-ungraded)' : `var(--grade-${band})`

/** CSS custom-property reference for a band's readable foreground. */
export const gradeFgVar = (band: GradeBand | undefined): string =>
  band == null ? 'var(--grade-ungraded-fg)' : `var(--grade-${band}-fg)`
