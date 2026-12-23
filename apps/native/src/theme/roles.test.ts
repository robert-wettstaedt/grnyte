import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { describe, expect, it } from 'vitest'
import { fromMaterial, IOS_ROLES, navigationColors } from './roles'

function contrast(a: string, b: string) {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (high + 0.05) / (low + 0.05)
}

/** WCAG relative luminance of an opaque `#rrggbb`. */
function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((at) => {
    const channel = parseInt(hex.slice(at, at + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe.each(['dark', 'light'] as const)('the iOS roles in %s', (scheme) => {
  const roles = IOS_ROLES[scheme]

  it('holds only hex values, which React Native parses', () => {
    expect(Object.values(roles).filter((value) => !/^#[0-9a-f]{6}([0-9a-f]{2})?$/.test(value))).toEqual([])
  })

  it('tints with the brand violet of that appearance', () => {
    expect([roles.tint, roles.onTint]).toEqual([BRAND_COLORS[scheme].tint, BRAND_COLORS[scheme].onTint])
  })

  it('keeps text readable on its ground', () => {
    expect(contrast(roles.text, roles.background)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(roles.text, roles.surface)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(roles.onTint, roles.tint)).toBeGreaterThanOrEqual(4.5)
  })
})

it('takes each role from its Material colour', () => {
  const material = {
    error: 'error',
    onPrimary: 'onPrimary',
    onSecondaryContainer: 'onSecondaryContainer',
    onSurface: 'onSurface',
    onSurfaceVariant: 'onSurfaceVariant',
    outline: 'outline',
    primary: 'primary',
    secondaryContainer: 'secondaryContainer',
    surface: 'surface',
    surfaceContainer: 'surfaceContainer',
    surfaceContainerHighest: 'surfaceContainerHighest',
  }
  expect(fromMaterial(material)).toEqual({
    background: 'surface',
    border: 'outline',
    error: 'error',
    fill: 'surfaceContainerHighest',
    muted: 'onSurfaceVariant',
    onSelected: 'onSecondaryContainer',
    onTint: 'onPrimary',
    selected: 'secondaryContainer',
    surface: 'surfaceContainer',
    text: 'onSurface',
    tint: 'primary',
  })
})

it('names the roles for the navigator', () => {
  expect(navigationColors(IOS_ROLES.light)).toEqual({
    background: IOS_ROLES.light.background,
    border: IOS_ROLES.light.border,
    card: IOS_ROLES.light.surface,
    notification: IOS_ROLES.light.error,
    primary: IOS_ROLES.light.tint,
    text: IOS_ROLES.light.text,
  })
})
