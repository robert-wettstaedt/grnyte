/**
 * Accessible difficulty scale, easy → hard (band 1 → 4), sampled across most of
 * the magma colormap (t ≈ 0.33–0.94) for the widest separation between tiers.
 * Luminance decreases monotonically across the four bands, so the order survives
 * grayscale and every kind of colour-vision deficiency. Bands 1–3 clear 3:1 on
 * the dark app surface; the hard tier is a deep purple (~1.9:1): low contrast
 * but still a distinct shape, and the rarest tier. The web's `tokens.test.ts`
 * compares every colour in this file with grnyte.css.
 */
export const GRADE_COLORS = ['#fde2a3', '#fa815f', '#c43c75', '#701f81'] as const

/**
 * Neutral colour for routes with no grade: shared by the donut, topo lines and
 * row chips so "ungraded" reads the same everywhere. A desaturated grey keeps it
 * distinct from the saturated tiers; its luminance (~0.55) sits in the gap
 * between the very-easy and easy tiers so it stays distinguishable in grayscale /
 * under monochromacy too (a mid grey would collide with the easy tier).
 */
export const UNGRADED_COLOR = '#c4c4c8'

/** The same on a dark surface, where the light one would be the brightest thing in a row. */
export const UNGRADED_COLOR_DARK = '#8a888c'

/** One accent per stored ascent type. */
export const ASCENT_STATUS_COLORS = {
  attempt: '#4697e4',
  flash: '#eab946',
  redpoint: '#3bb360',
  repeat: '#3fc0c0',
} as const

/** Difficulty band of the grade heat scale (1 = very easy → 4 = hard). */
export type GradeBand = 1 | 2 | 3 | 4

/** The thresholds are grade ids, so they hold only while the ladder is contiguous and ordered easy to hard. The web's
 *  `grades.test.ts` pins both. */
export const getGradeBand = (gradeFk: null | number | undefined): GradeBand | undefined => {
  if (gradeFk == null) {
    return undefined
  }
  if (gradeFk <= 4) {
    return 1
  }
  if (gradeFk <= 11) {
    return 2
  }
  if (gradeFk <= 16) {
    return 3
  }
  return 4
}

export const getGradeColor = (grade: null | number | undefined | { id: number }): string => {
  const band = getGradeBand(typeof grade === 'object' ? grade?.id : grade)
  return band == null ? UNGRADED_COLOR : GRADE_COLORS[band - 1]
}
