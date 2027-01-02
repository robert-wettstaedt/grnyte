import { ASCENT_STATUS_COLORS, BRAND_COLORS } from '@grnyte/shared/theme/colors'

/** Every colour a screen draws in JavaScript, as hex: React Native parses no `oklch()`. */
export type Roles = {
  background: string
  border: string
  /** A thin line between parts of one card. */
  divider: string
  error: string
  /** The ground of a placeholder, a picture that loads or code: it shows on `background` and on `surface`. */
  fill: string
  muted: string
  onSelected: string
  onTint: string
  /** Text on a wash of `tint` (`TINT_WASH`), where `tint` itself is too light to read. */
  onTintWash: string
  selected: string
  surface: string
  text: string
  tint: string
}

/** The kinds of point of a topo line, on a photo in both appearances. As in the PWA. */
export const POINT_COLORS = { middle: '#fafafa', start: BRAND_COLORS.light.tint, top: ASCENT_STATUS_COLORS.redpoint }

/** A notice that asks for attention, in both appearances. */
export const NOTICE = { ground: '#f5bf45', ink: '#452b00' }

/** How strong `tint` lies over the ground of a part that stands out. */
export const TINT_WASH = 0.15

/** That wash as one color, for what has no layer of its own. Android's colors end in their alpha. */
export const tintWash = (tint: string) => `${tint.slice(0, 7)}${Math.round(TINT_WASH * 255).toString(16)}`

/** `tint` over `ground` at `share`, as one opaque color. Only the six digits count: Android's colors end in their alpha. */
export const mixed = (ground: string, tint: string, share: number) =>
  `#${[1, 3, 5]
    .map((at) => {
      const [top, below] = [tint, ground].map((hex) => parseInt(hex.slice(at, at + 2), 16))
      return Math.round(top * share + below * (1 - share))
        .toString(16)
        .padStart(2, '0')
    })
    .join('')}`

/** Apple's system colours written out, with grnyte's violet as the tint. They do not follow "Increase Contrast". */
export const IOS_ROLES: { dark: Roles; light: Roles } = {
  dark: {
    background: '#000000',
    border: '#38383a',
    divider: '#38383a',
    error: '#ff4245',
    fill: '#7878805c',
    muted: '#ebebf599',
    onSelected: BRAND_COLORS.dark.tint,
    onTint: BRAND_COLORS.dark.onTint,
    onTintWash: '#d2ade7',
    selected: '#7878805c',
    surface: '#1c1c1e',
    text: '#ffffff',
    tint: BRAND_COLORS.dark.tint,
  },
  light: {
    background: '#ffffff',
    border: '#c6c6c8',
    divider: '#c6c6c8',
    error: '#ff383c',
    fill: '#78788033',
    muted: '#3c3c4399',
    onSelected: BRAND_COLORS.light.tint,
    onTint: BRAND_COLORS.light.onTint,
    onTintWash: '#682486',
    selected: '#78788033',
    surface: '#f2f2f7',
    text: '#000000',
    tint: BRAND_COLORS.light.tint,
  },
}

type Material = Record<
  | 'error'
  | 'onPrimary'
  | 'onPrimaryContainer'
  | 'onSecondaryContainer'
  | 'onSurface'
  | 'onSurfaceVariant'
  | 'outline'
  | 'outlineVariant'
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
  divider: material.outlineVariant,
  error: material.error,
  fill: material.surfaceContainerHighest,
  muted: material.onSurfaceVariant,
  onSelected: material.onSecondaryContainer,
  onTint: material.onPrimary,
  onTintWash: material.onPrimaryContainer,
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
