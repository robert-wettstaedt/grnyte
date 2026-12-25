import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { describe, expect, it } from 'vitest'
import { contrast } from './contrast'
import { fromMaterial, IOS_ROLES, navigationColors } from './roles'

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
