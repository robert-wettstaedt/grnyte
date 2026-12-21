import { fromMercator, toMercator } from '#geo/mercator'

// Google's encoded polyline format, five decimals: how `areas.geo_paths` stores an approach path.
const FACTOR = 1e5

/** The `[lat, long]` points of a stored path. Never throws: a path cut mid-point ends in a NaN longitude. */
export function decodePath(encoded: string): [number, number][] {
  const deltas = decodeNumbers(encoded)
  const path: [number, number][] = []
  let lat = 0
  let long = 0

  for (let i = 0; i < deltas.length; i += 2) {
    lat += deltas[i]
    long += deltas[i + 1]
    path.push([lat / FACTOR, long / FACTOR])
  }

  return path
}

/** A `[lat, long]` path as the text `areas.geo_paths` stores. */
export function encodePath(path: [number, number][]): string {
  let encoded = ''
  let lastLat = 0
  let lastLong = 0

  for (const [lat, long] of path) {
    // Through metres and back, as OpenLayers did: rounding the degrees directly can change the last digit.
    const [roundLong, roundLat] = fromMercator(toMercator([long, lat])).map(toFixedPoint)
    encoded += encodeNumber(roundLat - lastLat) + encodeNumber(roundLong - lastLong)
    lastLat = roundLat
    lastLong = roundLong
  }

  return encoded
}

function decodeNumbers(encoded: string): number[] {
  const numbers: number[] = []
  let current = 0
  let shift = 0

  for (let i = 0; i < encoded.length; i++) {
    const bits = encoded.charCodeAt(i) - 63
    current |= (bits & 0x1f) << shift
    if (bits < 0x20) {
      numbers.push(current & 1 ? ~(current >> 1) : current >> 1)
      current = 0
      shift = 0
    } else {
      shift += 5
    }
  }

  return numbers
}

/** Zigzag, then five bits per character, lowest first; a set sixth bit means more follow. */
function encodeNumber(value: number): string {
  let rest = value < 0 ? ~(value << 1) : value << 1
  let encoded = ''
  while (rest >= 0x20) {
    encoded += String.fromCharCode((0x20 | (rest & 0x1f)) + 63)
    rest >>= 5
  }
  return encoded + String.fromCharCode(rest + 63)
}

/** Rounds halves away from zero, so a path and its mirror image round alike. */
function toFixedPoint(degrees: number): number {
  const value = degrees * FACTOR
  return value < 0 ? Math.ceil(value - 0.5) : Math.round(value)
}
