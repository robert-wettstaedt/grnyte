import {
  ASCENT_STATUS_COLORS,
  BRAND_COLORS,
  GRADE_COLORS,
  GRADE_TEXT_COLORS,
  UNGRADED_COLOR,
  UNGRADED_COLOR_DARK,
  UNGRADED_TEXT_COLOR,
} from '@grnyte/shared/theme/colors'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const css = readFileSync('src/grnyte.css', 'utf8')
const darkStart = css.indexOf("[data-theme='grnyte'].dark {")

/** The conversion of CSS Color 4, for colours inside sRGB. */
function oklchToHex(lightness: number, chroma: number, hue: number): string {
  const a = chroma * Math.cos((hue * Math.PI) / 180)
  const b = chroma * Math.sin((hue * Math.PI) / 180)
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3
  const linear = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
  const channels = linear.map((value) => (value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055))
  return `#${channels
    .map((value) =>
      Math.round(value * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

/** A token's value in one block of the theme, as `#rrggbb`. */
function token(block: string, name: string): string {
  const value = new RegExp(`${name}: ([^;]+);`).exec(block)?.[1]
  if (value == null) throw new Error(`${name} is not in grnyte.css`)

  const alias = /^var\((.+)\)$/.exec(value)?.[1]
  if (alias != null) return token(block, alias)

  const oklch = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(value)
  return oklch == null ? value : oklchToHex(Number(oklch[1]), Number(oklch[2]), Number(oklch[3]))
}

describe('the shared colours against grnyte.css', () => {
  const light = css.slice(0, darkStart)
  // The dark block first: a token it does not override is read from the light one.
  const dark = css.slice(darkStart) + light

  it('has the grade ramp and the ungraded neutral of both modes', () => {
    expect([1, 2, 3, 4].map((band) => token(light, `--grade-${band}`))).toEqual([...GRADE_COLORS])
    expect(token(light, '--grade-ungraded')).toBe(UNGRADED_COLOR)
    expect(token(dark, '--grade-ungraded')).toBe(UNGRADED_COLOR_DARK)
  })

  it('has the text colour of each grade band and of the ungraded neutral', () => {
    expect([1, 2, 3, 4].map((band) => token(light, `--grade-${band}-fg`))).toEqual([...GRADE_TEXT_COLORS])
    expect(token(light, '--grade-ungraded-fg')).toBe(UNGRADED_TEXT_COLOR)
  })

  it('has the brand violet and its text colour of both modes', () => {
    const pair = (block: string) => ({
      onTint: token(block, '--color-primary-contrast-500'),
      tint: token(block, '--color-primary-500'),
    })
    expect({ dark: pair(dark), light: pair(light) }).toEqual(BRAND_COLORS)
  })

  it('has the ascent status accents', () => {
    expect({
      attempt: token(light, '--st-proj'),
      flash: token(light, '--st-flash'),
      redpoint: token(light, '--st-redpoint'),
      repeat: token(light, '--st-repeat'),
    }).toEqual(ASCENT_STATUS_COLORS)
  })
})
