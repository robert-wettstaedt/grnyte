/** Long-edge px of the generated derivatives: thumbnail tiles + the full-screen viewer. */
export const DERIVATIVE_SIZES = [256, 1024] as const

export type DerivativeSize = (typeof DERIVATIVE_SIZES)[number]

/** The route that serves stored images. Only {@link imageSrc} builds these URLs. */
export const IMAGE_ROUTE = '/image/'

/**
 * The path serving `path`: the `size` derivative, or the untouched original (several MB) without one.
 * `size` is no plain number: the server rounds a width with no derivative behind it up to the next file.
 */
export const imageSrc = (path: string, size?: DerivativeSize): string =>
  `${IMAGE_ROUTE}${path.replace(/^\/+/, '')}${size == null ? '' : `?w=${size}`}`
