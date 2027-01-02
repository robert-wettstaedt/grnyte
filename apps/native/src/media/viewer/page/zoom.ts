// Everything here runs on the UI thread, inside the gestures. Constants, in this order: a worklet takes what it calls
// along when it is defined, so what it calls comes first.

/** Offsets and points count from the middle of the box. */
export interface Point {
  x: number
  y: number
}
export interface Size {
  height: number
  width: number
}
export interface Zoom extends Point {
  /** 1 is fit. */
  scale: number
}

export const FIT: Zoom = { scale: 1, x: 0, y: 0 }
const LARGEST = 4
/** How a zoom that no finger holds gets where it goes. */
export const SETTLE = { dampingRatio: 1, duration: 350 }

/** The photo's size when it just fits the box: the box itself while its shape is unknown. */
export const fitted = (box: Size, aspect: number | undefined): Size => {
  'worklet'
  if (!aspect) return box
  const width = Math.min(box.width, box.height * aspect)
  return { height: width / aspect, width }
}

/** Four times, or as far as it takes the photo to cover the box. */
export const largest = (box: Size, photo: Size): number => {
  'worklet'
  return Math.max(LARGEST, box.width / photo.width, box.height / photo.height)
}

/** How far the photo can move from the middle, on each axis, before its edge comes in. */
export const reach = (scale: number, box: Size, photo: Size): Point => {
  'worklet'
  return {
    x: Math.max(0, (photo.width * scale - box.width) / 2),
    y: Math.max(0, (photo.height * scale - box.height) / 2),
  }
}

export const pinned = (zoom: Zoom, box: Size, photo: Size): Zoom => {
  'worklet'
  const { x, y } = reach(zoom.scale, box, photo)
  // `|| 0`: no negative zero.
  const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value)) || 0
  return { scale: zoom.scale, x: clamp(zoom.x, x), y: clamp(zoom.y, y) }
}

/** `scale`, with the photo's point under `point` staying there as far as the edges allow. */
export const zoomedAbout = (zoom: Zoom, scale: number, point: Point, box: Size, photo: Size, smallest = 1): Zoom => {
  'worklet'
  const next = Math.max(smallest, Math.min(largest(box, photo), scale))
  const grown = next / zoom.scale
  const moved = { x: point.x - (point.x - zoom.x) * grown, y: point.y - (point.y - zoom.y) * grown }
  return pinned({ scale: next, ...moved }, box, photo)
}

/** Twice as large, and back to fit from the largest. */
export const doubleTapped = (zoom: Zoom, point: Point, box: Size, photo: Size): Zoom => {
  'worklet'
  if (zoom.scale >= largest(box, photo) - 1e-6) return FIT
  return zoomedAbout(zoom, zoom.scale * 2, point, box, photo)
}

/** Where a touch at `point` lies in the content as it is at fit. */
export const inContent = (zoom: Zoom, point: Point): Point => {
  'worklet'
  return { x: (point.x - zoom.x) / zoom.scale, y: (point.y - zoom.y) / zoom.scale }
}
