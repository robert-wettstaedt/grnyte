import { locate, placesOf, type AreaRow, type BlockRow, type Place } from './places/places'

// A made-up crag for the stories: one area of three sectors, one of them dense, with a parking spot.
const AT: [number, number] = [14.85, 57.005]

const area = (nid: number, name: string, type: string, parent_fk: null | number, parking: object[] = []): AreaRow => ({
  name,
  nid,
  parent_fk,
  parking: JSON.stringify(parking),
  type,
})

const AREAS = [
  area(1, 'Granite Hill', 'area', null),
  area(2, 'Upper Tier', 'sector', 1, [{ lat: AT[1] - 0.004, long: AT[0] - 0.006, nid: 1 }]),
  area(3, 'The Cave', 'sector', 1),
  area(4, 'Lone Stone', 'sector', 1),
]

const WIDE_AREAS = [
  area(5, 'Long Ridge', 'area', null),
  area(6, 'West Slabs', 'sector', 5),
  area(7, 'East Slabs', 'sector', 5),
]

const parentName = (sector: AreaRow) => [...AREAS, ...WIDE_AREAS].find(({ nid }) => nid === sector.parent_fk)?.name

const block = (
  nid: number,
  sector: AreaRow,
  east: number,
  north: number,
  grades: object,
  more: object = {},
): BlockRow => ({
  area: JSON.stringify({
    id: sector.nid,
    name: sector.name,
    parent: { id: sector.parent_fk, name: parentName(sector), type: 'area' },
    type: 'sector',
  }),
  area_fk: sector.nid,
  geolocation: JSON.stringify({ estimated: 0, lat: AT[1] + north, long: AT[0] + east, nid, ...more }),
  grade_counts: JSON.stringify(grades),
  name: nid % 4 === 0 ? '' : `Boulder ${nid}`,
  nid,
  order: nid,
  region_fk: 1,
})

const BLOCKS = [
  block(1, AREAS[1], -0.004, 0.002, { 4: 2, 9: 3 }),
  block(2, AREAS[1], -0.002, 0.003, { 12: 5, none: 1 }),
  block(3, AREAS[1], -0.003, 0.0045, {}, { estimated: 1 }),
  block(4, AREAS[1], -0.001, 0.0015, {}),
  // Close enough that most are dots until zoom 18.
  ...Array.from({ length: 9 }, (_, i) =>
    block(10 + i, AREAS[2], 0.003 + (i % 3) * 0.00012, -0.001 + Math.floor(i / 3) * 0.00008, { [8 + i]: i + 1 }),
  ),
  block(30, AREAS[3], 0.008, 0.004, { 20: 12 }),
]

export const CRAG: Place[] = placesOf(locate(BLOCKS, AREAS, 'Block'), AREAS, 'Parking')
export const CRAG_CENTRE = AT

const WIDE_BLOCKS = [
  ...[-0.016, -0.008, 0].flatMap((east, i) => [
    block(40 + i, WIDE_AREAS[1], east, 0.004, { 8: 4 }),
    block(50 + i, WIDE_AREAS[1], east, -0.004, { 11: 3 }),
  ]),
  block(60, WIDE_AREAS[2], 0.012, 0.005, { 5: 1 }),
  block(61, WIDE_AREAS[2], 0.016, -0.005, { 14: 2 }),
]

/** Two sectors whose outlines run through their names at the zooms where those sit below. */
export const WIDE: Place[] = placesOf(locate(WIDE_BLOCKS, WIDE_AREAS, 'Block'), WIDE_AREAS, 'Parking')
