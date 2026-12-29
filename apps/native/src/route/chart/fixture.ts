import { FONT_LADDER } from '../../forms/fields/grade/fixture'

const ROUTES = [3, 28, 41, 96, 180, 312, 274, 228, 161, 143, 88, 74, 39, 31, 18, 12, 7, 5, 2, 2, 1, 0, 0, 1]

/** Somebody with many routes, in every part of the scale. */
export const PYRAMID = new Map(FONT_LADDER.map(({ id }) => [id, ROUTES[id]]))
