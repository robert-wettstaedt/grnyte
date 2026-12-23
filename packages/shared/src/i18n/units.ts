const IMPERIAL_REGIONS = ['US', 'GB', 'LR', 'MM']

/** Whether people in a region (`US`, `DE`) read Fahrenheit and miles; metric when the region is unknown. */
export const isImperialRegion = (region: string | undefined): boolean =>
  region != null && IMPERIAL_REGIONS.includes(region)

const celsiusToFahrenheit = (celsius: number): number => celsius * 1.8 + 32
const fahrenheitToCelsius = (fahrenheit: number): number => (fahrenheit - 32) / 1.8

const SYMBOLS = {
  celsius: '°C',
  fahrenheit: '°F',
  foot: 'ft',
  inch: 'in',
  kilometer: 'km',
  'kilometer-per-hour': 'km/h',
  meter: 'm',
  mile: 'mi',
  'mile-per-hour': 'mph',
  millimeter: 'mm',
}
type Unit = keyof typeof SYMBOLS

/**
 * A number in the unit it is ALREADY in, localized, never converted.
 * By hand, because Hermes on iOS ignores the `unit` of `style: 'unit'` and converts to the region's own.
 */
function formatUnit(value: number, unit: Unit, locale: string, maximumFractionDigits = 0): string {
  const number = new Intl.NumberFormat(locale, { maximumFractionDigits }).format(value)
  const german = locale.startsWith('de')
  const symbol = german && unit === 'mile-per-hour' ? 'mi/h' : SYMBOLS[unit]
  return `${number}${symbol.startsWith('°') && !german ? '' : ' '}${symbol}`
}

/** "18°C" / "18 °C" / "64°F" for a Celsius value: the unit from the reader's system, the spacing from their language. */
export const formatCelsius = (celsius: number, locale: string, imperial: boolean): string =>
  // `|| 0`: Intl writes the minus zero that rounding -0.4 gives as "-0°C".
  formatUnit(
    Math.round(imperial ? celsiusToFahrenheit(celsius) : celsius) || 0,
    imperial ? 'fahrenheit' : 'celsius',
    locale,
  )

/** "45%" in English, "45 %" (no-break space) in German. Takes whole percent, as the column stores it. */
export const formatHumidity = (humidity: number, locale: string): string =>
  new Intl.NumberFormat(locale, { maximumFractionDigits: 0, style: 'percent' }).format(humidity / 100)

export const formatWind = (kmh: number, locale: string, imperial: boolean): string =>
  imperial ? formatUnit(kmh / 1.609344, 'mile-per-hour', locale) : formatUnit(kmh, 'kilometer-per-hour', locale)

/** "0.4 mm" / "0.02 in" for millimetres; a drizzle gets a third decimal of an inch, or it would read as no rain. */
export function formatRain(mm: number, locale: string, imperial: boolean): string {
  const inches = mm / 25.4
  return imperial ? formatUnit(inches, 'inch', locale, inches < 0.01 ? 3 : 2) : formatUnit(mm, 'millimeter', locale, 1)
}

/** "18°C · 45%" from an ascent's optional conditions; empty when neither is set. */
export const formatConditions = (
  temperature: number | undefined,
  humidity: number | undefined,
  locale: string,
  imperial: boolean,
): string =>
  [
    temperature == null ? null : formatCelsius(temperature, locale, imperial),
    humidity == null ? null : formatHumidity(humidity, locale),
  ]
    .filter(Boolean)
    .join(' · ')

/**
 * The temperature input's domain in the reader's unit; the column stores whole Celsius either way,
 * so a Fahrenheit value can come back a degree off (60 °F stores as 16 °C and reads back as 61 °F).
 */
export const temperatureField = (
  locale: string,
  imperial: boolean,
): {
  format: (shown: number) => string
  fromInput?: (shown: number) => number
  max: number
  min: number
  step: number
  toInput?: (stored: number) => number
  unit: string
} =>
  imperial
    ? {
        format: (fahrenheit) => formatUnit(fahrenheit, 'fahrenheit', locale),
        fromInput: fahrenheitToCelsius,
        max: 104,
        min: 14,
        step: 5,
        toInput: celsiusToFahrenheit,
        unit: '°F',
      }
    : { format: (celsius) => formatUnit(celsius, 'celsius', locale), max: 40, min: -10, step: 2, unit: '°C' }

/** The unit a distance reads best in. To the nearest 10 from 100 m (300 ft) on, but exact below: the feed
 *  reports how far a pin moved, and a 4 m nudge must not read as "0 m". */
const pickDistanceUnit = (metres: number, imperial: boolean): { unit: Unit; value: number } => {
  if (imperial) {
    const feet = metres / 0.3048
    return metres < 1609.344
      ? { unit: 'foot', value: feet < 300 ? Math.round(feet) : Math.round(feet / 10) * 10 }
      : { unit: 'mile', value: metres / 1609.344 }
  }
  return metres < 1000
    ? { unit: 'meter', value: metres < 100 ? Math.round(metres) : Math.round(metres / 10) * 10 }
    : { unit: 'kilometer', value: metres / 1000 }
}

/** "18 km" / "300 m" / "0.5 mi" for a raw metre value; "1,5 km" for a German reader. */
export const formatMetres = (metres: number, locale: string, imperial: boolean): string => {
  const { unit, value } = pickDistanceUnit(metres, imperial)
  return formatUnit(value, unit, locale, value < 10 ? 1 : 0)
}
