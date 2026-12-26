/** A color without its alpha, and that alpha from 0 to 1. Only `#rrggbbaa` has one. */
export const splitAlpha = (color: string): [string, number] =>
  /^#[\da-f]{8}$/i.test(color) ? [color.slice(0, 7), Number.parseInt(color.slice(7), 16) / 255] : [color, 1]
