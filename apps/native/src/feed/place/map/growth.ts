/** How far a still map grows with large text, and what stands on it. */
export const GROWS = 2
export const growthOf = (fontScale: number) => Math.min(Math.max(fontScale, 1), GROWS)
