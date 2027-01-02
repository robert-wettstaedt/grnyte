import type { TopoEditor } from '@grnyte/shared/topo/editor/session'
import { toleranceOf } from '@grnyte/shared/topo/editor/snap'
import type { Point, Size } from '../../../../media/viewer/page/zoom'
import { isFull } from '../../panel/kinds'
import type { Grab } from './targets'

/** How far a point reaches for another line's hold, in dp on the screen. */
const SNAP = 24

/** What is shown while a finger draws. Places are shares of the photo. */
export interface Aim {
  /** A point that lifting the finger would add. */
  adds: boolean
  /** Where the point lands. */
  focus: Point
  /** The hold that it snaps to, or the point that lifting the finger would select. */
  ring: Point | undefined
}

/** A place in dp from the middle of the photo, `drawn` large, as shares of it. */
export const shareOf = ({ x, y }: Point, { height, width }: Size): Point => ({
  x: Math.min(1, Math.max(0, x / width + 0.5)),
  y: Math.min(1, Math.max(0, y / height + 0.5)),
})

/** The finger came down. `scale` is how much larger than at fit the photo is seen. */
export function begin(editor: TopoEditor, scale: number, drawn: Size) {
  editor.snapTolerance = toleranceOf(SNAP, scale, drawn)
  editor.beginStroke()
}

/** The finger left at `at`. Without a move it was a tap on what it held. */
export function lift(editor: TopoEditor, grab: Grab, at: Point, moved: boolean, drawn: Size) {
  if (grab.kind === 'place') {
    const { x, y } = shareOf(at, drawn)
    const { pointType } = editor
    // A full kind would place no more, and each try would still be a step to undo.
    if (editor.place(x, y) === 'place' && pointType != null && isFull(editor, pointType)) editor.pointType = undefined
  } else if (!moved && grab.kind === 'point') editor.selectPoint(grab.id)
  else if (!moved && grab.kind === 'insert') editor.insertMiddleAfter(grab.afterId, grab.x, grab.y)
  editor.endStroke()
}

/** What the finger holds goes from `from` to `to`, and what shows of it. */
export function move(editor: TopoEditor, grab: Grab, from: Point, to: Point, drawn: Size): Aim | undefined {
  const at = shareOf(to, drawn)
  if (grab.kind === 'place') {
    const intent = editor.placementIntentAt(at.x, at.y)
    if (intent == null) return undefined
    const adds = intent.kind === 'place'
    return { adds, focus: adds ? intent : intent.point, ring: adds ? intent.snapped : intent.point }
  }
  if (grab.kind === 'point') {
    const ring = editor.dragPoint(grab.id, at.x, at.y)
    return { adds: false, focus: ring ?? at, ring }
  }
  const { selectedRouteFk } = editor
  if (grab.kind === 'line' && selectedRouteFk != null) {
    editor.dragLine(selectedRouteFk, (to.x - from.x) / drawn.width, (to.y - from.y) / drawn.height)
  }
  return undefined
}
