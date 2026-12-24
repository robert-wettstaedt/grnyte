interface Point {
  pageX?: number
  pageY?: number
}

/** Whether a press moved like a drag. A screen reader's press has no position, and is none. */
export const dragged = (from: Point, to: Point) =>
  Math.hypot(Number(to.pageX) - Number(from.pageX), Number(to.pageY) - Number(from.pageY)) >= 10
