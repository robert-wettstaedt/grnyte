import type { Coords } from '$lib/map/base/map'

/** Degrees times ten: whole numbers, so a centre has no rounding error. */
const TENTHS = 10

/** The 0.1 degree cell around a point. Its centre is the only position CondiCaster is ever sent. */
export function gridCell({ lat, long }: Coords): { centre: Coords; key: string } {
  const row = Math.floor(lat * TENTHS)
  const column = Math.floor(long * TENTHS)
  return { centre: { lat: middle(row), long: middle(column) }, key: `${row}:${column}` }
}

const middle = (index: number) => (index * 10 + 5) / 100
