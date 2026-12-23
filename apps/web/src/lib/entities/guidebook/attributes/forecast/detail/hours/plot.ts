import type { ForecastHour } from '../../provider/schema'

type Values = (null | number)[]

/** The least each plot spans, so a calm day does not look like a storm. */
const LEAST = { humidity: 100, rain: 2, score: 5, temperature: 10, wind: 30 }

/** Where a value lies in its plot, from 0 at the bottom to 1. All start at zero but the temperature, which has none. */
export function scaleOf(key: Exclude<keyof ForecastHour, 'at'>, values: Values): (value: number) => number {
  const known = values.filter((value) => value != null)
  const high = Math.max(...known)
  const low = key === 'temperature' ? Math.min(...known) : 0
  const span = Math.max(LEAST[key], high - low)
  // A temperature that moves less than the plot spans runs through its middle.
  const from = key === 'temperature' ? (high + low - span) / 2 : 0
  return (value) => (value - from) / span
}

/** A line through the middle of each hour's column, broken where an hour has no value. */
export const linePath = (values: Values, share: (value: number) => number): string =>
  values
    .map((value, hour) => {
      if (value == null) return ''
      const point = `${hour + 0.5} ${1 - share(value)}`
      // The empty stroke after a move draws an hour that stands alone.
      return hour > 0 && values[hour - 1] != null ? `L${point}` : `M${point}h0`
    })
    .join('')
