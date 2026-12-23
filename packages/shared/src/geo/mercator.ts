const RADIUS = 6378137

/** Half the width of the square world map (EPSG:3857), in metres. */
export const HALF_SIZE = Math.PI * RADIUS

/** Metres per point at a zoom, with tiles of 256 points. */
export const resolutionAt = (zoom: number) => (2 * HALF_SIZE) / 256 / 2 ** zoom

/** Where OpenLayers clamps y, far past `HALF_SIZE`; stored paths were written with it. */
const MAX_Y = RADIUS * Math.log(Math.tan(Math.PI / 2))

/** `[x, y]` in EPSG:3857 metres to `[long, lat]` in degrees. */
export function fromMercator([x, y]: [number, number]): [number, number] {
  return [(180 * x) / HALF_SIZE, (360 * Math.atan(Math.exp(y / RADIUS))) / Math.PI - 90]
}

/** `[long, lat]` in degrees to `[x, y]` in EPSG:3857 metres. */
export function toMercator([long, lat]: [number, number]): [number, number] {
  const y = RADIUS * Math.log(Math.tan((Math.PI * (lat + 90)) / 360))
  return [(HALF_SIZE * long) / 180, Math.max(-MAX_Y, Math.min(MAX_Y, y))]
}
