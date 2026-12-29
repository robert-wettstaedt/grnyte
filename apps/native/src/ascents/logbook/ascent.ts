import type { Ascent } from '../ascent'

/** An ascent in a list of one climber's own: it names its route, since the climber is the same in every row. */
export interface LogbookAscent extends Ascent {
  route: {
    /** The community's grade. The climber's own is the ascent's. */
    gradeFk: number | undefined
    id: number
    name: string
    /** The area, then the block. */
    places: readonly string[]
    /** The community's stars. */
    rating: number | undefined
  }
}
