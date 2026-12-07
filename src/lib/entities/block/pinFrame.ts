type Coords = { lat: number; long: number }

const MAX_ZOOM = 15
/** Half the room the two pin tips may spread over on the 144 px tall preview, in CSS px. */
const HALF_SPAN_X = 60
const HALF_SPAN_Y = 44
/** Tips sit this far below the preview's middle: a pin and its tag reach about 47 px above its tip. */
const TAG_ROOM = 24

const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) / (2 * Math.PI)
const latOf = (y: number) => ((2 * Math.atan(Math.exp(y * 2 * Math.PI)) - Math.PI / 2) * 180) / Math.PI

/** A static preview holding `pin` and, when given, `other`: the center and zoom, and each pin's offset from the center
 *  in CSS px (256 px tiles, y down). One pin keeps today's frame. */
export function pinFrame(pin: Coords, other?: Coords | null) {
  if (other == null) return { center: pin, offset: [0, 0] as const, otherOffset: undefined, zoom: MAX_ZOOM }
  // Fractions of the world between the two, east and south.
  const dx = (other.long - pin.long) / 360
  const dy = mercatorY(pin.lat) - mercatorY(other.lat)
  const fit = Math.min((2 * HALF_SPAN_X) / (Math.abs(dx) * 256), (2 * HALF_SPAN_Y) / (Math.abs(dy) * 256))
  const zoom = Math.min(MAX_ZOOM, Math.floor(Math.log2(fit)))
  const world = 256 * 2 ** zoom
  return {
    center: {
      lat: latOf((mercatorY(pin.lat) + mercatorY(other.lat)) / 2 + TAG_ROOM / world),
      long: (pin.long + other.long) / 2,
    },
    offset: [(-dx * world) / 2, (-dy * world) / 2 + TAG_ROOM] as const,
    otherOffset: [(dx * world) / 2, (dy * world) / 2 + TAG_ROOM] as const,
    zoom,
  }
}
