import { resolutionAt } from '@grnyte/shared/geo/mercator'
import type { createView, Padding } from './view'

type View = ReturnType<typeof createView>

/** `view`, with every move ending in the middle of what `covered` leaves free, at `zoomed` where given. */
export const freeView = (view: View, [top, right, bottom, left]: Padding, zoomed?: number): View => ({
  ...view,
  animate({ center, zoom, ...move }, done) {
    const to = zoomed ?? zoom ?? view.getZoom() ?? 0
    const perPoint = resolutionAt(to)
    const shifted = center && [center[0] - ((left - right) / 2) * perPoint, center[1] + ((top - bottom) / 2) * perPoint]
    view.animate({ ...move, center: shifted, zoom: zoomed ?? zoom }, done)
  },
})
