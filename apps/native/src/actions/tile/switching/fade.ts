import { cubicBezier } from 'react-native-reanimated'

/** Material's "expressive fast effects": how the color and opacity of a small part change. */
export const fade = (property: 'backgroundColor' | 'opacity', still: boolean) =>
  ({
    transitionDuration: still ? 0 : 150,
    transitionProperty: property,
    transitionTimingFunction: cubicBezier(0.31, 0.94, 0.34, 1),
  }) as const
