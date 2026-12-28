import { expect, it } from 'vitest'
import { locate, placesOf, type AreaRow, type BlockRow } from '../../../map/markers/places/places'
import { startOf } from './start'

const area = (nid: number, parent_fk: null | number, parking: null | string = null): AreaRow => ({
  name: `Area ${nid}`,
  nid,
  parent_fk,
  parking,
  type: 'area',
})
const block = (nid: number, area_fk: number, lat: number, long: number): BlockRow => ({
  area: null,
  area_fk,
  geolocation: JSON.stringify({ estimated: 0, lat, long }),
  grade_counts: null,
  name: null,
  nid,
  order: 0,
  region_fk: 1,
})

/** Valley 1 holds crag 2 with the sectors 3 and 4, and crag 5 with sector 6. Another valley is 7. */
const AREAS = [area(1, null), area(2, 1), area(3, 2), area(4, 2), area(5, 1), area(6, 5), area(7, null)]

function start(
  areaId: number,
  blocks: BlockRow[],
  { areas = AREAS, pin = null as Parameters<typeof startOf>[0]['pin'] } = {},
) {
  const located = locate(blocks, areas, 'Block')
  return startOf({ areaId, areas, located, pin, places: placesOf(located, areas, 'Parking') })
}
const round = ({ extent }: ReturnType<typeof startOf>) => extent?.map((degrees) => Number(degrees.toFixed(4)))

it("starts close on the form's own spot", () => {
  expect(start(3, [], { pin: { estimated: false, lat: 50.5, long: 8.25 } })).toEqual({ center: [50.5, 8.25], zoom: 17 })
})

it('frames the blocks of the same sector, in degrees with the latitude first', () => {
  const blocks = [block(1, 3, 50.5, 8.2), block(2, 3, 50.6, 8.3), block(3, 4, 50.9, 8.9)]
  expect(round(start(3, blocks))).toEqual([50.5, 8.2, 50.6, 8.3])
})

it('goes up to the first area that has any, however deep below it they lie', () => {
  const blocks = [block(1, 6, 50.5, 8.2), block(2, 7, 51, 9)]
  expect(round(start(3, blocks))).toEqual([50.5, 8.2, 50.5, 8.2])
})

it('frames all blocks when no area above has one', () => {
  expect(round(start(3, [block(1, 7, 50.5, 8.2), block(2, 7, 50.6, 8.3)]))).toEqual([50.5, 8.2, 50.6, 8.3])
})

it('frames the parking when no block has a location', () => {
  const areas = [area(3, null, JSON.stringify([{ lat: 50.4, long: 8.1, nid: 9 }]))]
  expect(round(start(3, [], { areas }))).toEqual([50.4, 8.1, 50.4, 8.1])
})

it('shows the globe when there is nothing at all', () => {
  expect(start(3, [])).toEqual({ center: [30, 0], zoom: 1 })
})
