import {
  formatCelsius,
  formatConditions,
  formatHumidity,
  formatMetres,
  formatRain,
  formatWind,
  isImperialRegion,
  temperatureField,
} from '#i18n/units'
import { describe, expect, it, vi } from 'vitest'

it.each([
  ['US', true],
  ['GB', true],
  ['LR', true],
  ['MM', true],
  ['DE', false],
  [undefined, false],
])('isImperialRegion(%s) is %s', (region, imperial) => {
  expect(isImperialRegion(region)).toBe(imperial)
})

describe('formatCelsius', () => {
  it('in English', () => expect(formatCelsius(18, 'en', false)).toBe('18°C'))
  it('in German, with a space', () => expect(formatCelsius(18, 'de', false)).toBe('18 °C'))
  it('converts for an imperial reader', () => expect(formatCelsius(18, 'en', true)).toBe('64°F'))
  it('takes the unit from the system and the spacing from the language', () =>
    expect(formatCelsius(-5, 'de', true)).toBe('23 °F'))
  it('writes just below zero as 0, not as minus 0', () => {
    expect(formatCelsius(-0.4, 'en', false)).toBe('0°C')
    expect(formatCelsius(-18, 'en', true)).toBe('0°F')
  })
})

describe('formatHumidity', () => {
  it('in English', () => expect(formatHumidity(45, 'en')).toBe('45%'))
  it('in German, with a no-break space', () => expect(formatHumidity(45, 'de')).toBe('45\u00a0%'))
})

describe('formatConditions', () => {
  it('both', () => expect(formatConditions(18, 45, 'en', false)).toBe('18°C · 45%'))
  it('temperature only, imperial', () => expect(formatConditions(0, undefined, 'en', true)).toBe('32°F'))
  it('humidity only', () => expect(formatConditions(undefined, 0, 'en', false)).toBe('0%'))
  it('neither', () => expect(formatConditions(undefined, undefined, 'en', false)).toBe(''))
})

describe('temperatureField', () => {
  it('stays in Celsius, with nothing to convert', () => {
    const { format, ...field } = temperatureField('de', false)

    expect(field).toEqual({ max: 40, min: -10, step: 2, unit: '°C' })
    expect(format(18)).toBe('18 °C')
  })

  it('shows Fahrenheit without converting it again, and converts what is stored', () => {
    const { format, fromInput, toInput, ...field } = temperatureField('en', true)

    expect(field).toEqual({ max: 104, min: 14, step: 5, unit: '°F' })
    expect(format(64)).toBe('64°F')
    expect(toInput?.(-10)).toBe(14)
    expect(fromInput?.(104)).toBe(40)
  })
})

it.each([
  [4, 'en', false, '4 m'],
  [96, 'en', false, '96 m'],
  [104, 'en', false, '100 m'],
  [1_000, 'en', false, '1 km'],
  [1_500, 'en', false, '1.5 km'],
  [1_500, 'de', false, '1,5 km'],
  [18_400, 'en', false, '18 km'],
  [4, 'en', true, '13 ft'],
  [306, 'en', true, '1,000 ft'],
  [1_609.344, 'en', true, '1 mi'],
])('formatMetres(%d, %s, imperial %s) is %s', (metres, locale, imperial, text) => {
  expect(formatMetres(metres, locale, imperial)).toBe(text)
})

it.each([
  [12.4, 'en', false, '12 km/h'],
  [12.4, 'de', false, '12 km/h'],
  [12.4, 'en', true, '8 mph'],
  [12.4, 'de', true, '8 mi/h'],
  [0, 'en', false, '0 km/h'],
])('formatWind(%d, %s, imperial %s) is %s', (kmh, locale, imperial, text) => {
  expect(formatWind(kmh, locale, imperial)).toBe(text)
})

it.each([
  [25.4, 'en', true, '1 in'],
  [0.4, 'en', true, '0.02 in'],
  [0.4, 'en', false, '0.4 mm'],
  [0.4, 'de', false, '0,4 mm'],
  [0, 'en', false, '0 mm'],
  [0.1, 'en', true, '0.004 in'],
])('formatRain(%d, %s, imperial %s) is %s', (mm, locale, imperial, text) => {
  expect(formatRain(mm, locale, imperial)).toBe(text)
})

it('never asks Intl for a unit: Hermes on iOS picks its own', () => {
  const { NumberFormat } = Intl
  const format = vi.spyOn(Intl, 'NumberFormat').mockImplementation(function (locale, options) {
    return new NumberFormat(locale, options)
  })
  for (const imperial of [false, true]) {
    for (const write of [formatCelsius, formatMetres, formatRain, formatWind]) write(18, 'en', imperial)
    temperatureField('en', imperial).format(18)
  }

  expect(format).toHaveBeenCalled()
  expect(format.mock.calls.filter(([, options]) => options?.style === 'unit')).toEqual([])
  format.mockRestore()
})
