import { getLocale } from '../../../paraglide/runtime'

type Range = { max: number; min: number }
type Steps = Range & { step: number }

/** The nearest number the range allows. */
export const within = ({ max, min }: Range, value: number) => Math.min(max, Math.max(min, value))

/** What typed text stands for: always a number the form may save, or nothing. "5" on the way to "50" is held at the minimum. */
export function numberOf(text: string, { decimals = 0, ...range }: Range & { decimals?: number }): number | undefined {
  const typed = text.trim().replace(',', '.')
  if (!/^-?(\d+\.?\d*|\.\d+)$/.test(typed)) return undefined
  return within(range, Number(Number(typed).toFixed(decimals)))
}

/** The number as text to edit: no grouping, which would be read as a decimal sign. */
export const numberText = (value: number | undefined, locale: string) =>
  value == null ? '' : new Intl.NumberFormat(locale, { maximumFractionDigits: 6, useGrouping: false }).format(value)

/** A number of a queued write, which holds texts. */
export const queuedNumber = (text: string | undefined) => (text ? Number(text) : null)

/** The number of a field that is left: only typing changes it, so one from elsewhere may lie outside the range. */
export const leftWith = (
  text: string,
  value: number | undefined,
  range: Parameters<typeof numberOf>[1],
  locale: string,
) => (text === numberText(value, locale) ? value : numberOf(text, range))

/** Where minus and plus start in an empty field: the middle of the range, on a step. */
export const middleOf = ({ max, min, step }: Steps) => min + Math.round((max - min) / 2 / step) * step

/** One press of minus (-1) or plus (1). */
export const stepped = (value: number, presses: -1 | 1, steps: Steps) => within(steps, value + presses * steps.step)

export const withUnit = ({ unit, value }: { unit?: string; value: number | undefined }) =>
  value == null ? '' : [numberText(value, getLocale()), unit].filter(Boolean).join('\u00a0')
