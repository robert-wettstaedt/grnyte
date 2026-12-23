import { getLocale } from '$lib/paraglide/runtime'

/** Where each of CondiCaster's score bands after the first starts. */
const BANDS = [1, 2, 3, 3.8, 4.3, 4.8]

export const formatScore = (score: number): string =>
  new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }).format(score)

/** The colours of a score's band. By the score as shown, to one decimal, so number and colour agree. */
export function scoreStyle(score: number): string {
  const shown = Math.round(score * 10) / 10
  const band = 1 + BANDS.filter((start) => shown >= start).length
  return `background: var(--forecast-${band}); color: var(--forecast-${band}-fg)`
}
