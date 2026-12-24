import { BRAND_COLORS } from '@grnyte/shared/theme/colors'

/** Every colour a screen draws in JavaScript, as hex: React Native parses no `oklch()`. */
export type Roles = {
  background: string
  border: string
  error: string
  /** The ground of a placeholder, a picture that loads or code: it shows on `background` and on `surface`. */
  fill: string
  muted: string
  onSelected: string
  onTint: string
  selected: string
  surface: string
  text: string
  tint: string
}

/** Apple's system colours written out, with grnyte's violet as the tint. They do not follow "Increase Contrast". */
export const IOS_ROLES: { dark: Roles; light: Roles } = {
  dark: {
    background: '#000000',
    border: '#38383a',
    error: '#ff4245',
    fill: '#7878805c',
    muted: '#ebebf599',
    onSelected: BRAND_COLORS.dark.tint,
    onTint: BRAND_COLORS.dark.onTint,
    selected: '#7878805c',
    surface: '#1c1c1e',
    text: '#ffffff',
    tint: BRAND_COLORS.dark.tint,
  },
  light: {
    background: '#ffffff',
    border: '#c6c6c8',
    error: '#ff383c',
    fill: '#78788033',
    muted: '#3c3c4399',
    onSelected: BRAND_COLORS.light.tint,
    onTint: BRAND_COLORS.light.onTint,
    selected: '#78788033',
    surface: '#f2f2f7',
    text: '#000000',
    tint: BRAND_COLORS.light.tint,
  },
}

type Material = Record<
  | 'error'
  | 'onPrimary'
  | 'onSecondaryContainer'
  | 'onSurface'
  | 'onSurfaceVariant'
  | 'outline'
  | 'primary'
  | 'secondaryContainer'
  | 'surface'
  | 'surfaceContainer'
  | 'surfaceContainerHighest',
  string
>

/** The roles from a Material 3 palette, which Android generates from the violet. */
export const fromMaterial = (material: Material): Roles => ({
  background: material.surface,
  border: material.outline,
  error: material.error,
  fill: material.surfaceContainerHighest,
  muted: material.onSurfaceVariant,
  onSelected: material.onSecondaryContainer,
  onTint: material.onPrimary,
  selected: material.secondaryContainer,
  surface: material.surfaceContainer,
  text: material.onSurface,
  tint: material.primary,
})

/** What the navigator colours screens, headers and native tabs with. */
export const navigationColors = (roles: Roles) => ({
  background: roles.background,
  border: roles.border,
  card: roles.surface,
  notification: roles.error,
  primary: roles.tint,
  text: roles.text,
})
