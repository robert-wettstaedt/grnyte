import {
  AREA_ZOOMS,
  blockZooms,
  CROWDED_SECTOR_ZOOMS,
  CROWDED_TOP_AND_USUAL_ZOOMS,
  fade,
  type FadedElement,
  PARKING_ZOOMS,
  SECTOR_ZOOMS,
  SWAP_ZOOMS,
  type Zooms,
} from '@grnyte/shared/map/markers/fade';
import { hullOf, hullPad, type LonLat } from '@grnyte/shared/map/markers/hull';
import type { MarkerKind } from '@grnyte/shared/map/markers/look';
import { roomZooms } from '@grnyte/shared/map/markers/room';

import seeded from './region.json';

type Region = Omit<typeof seeded, 'areas'> & {
  areas: { grades?: Record<string, number | undefined>; id: number; name: string; parent: null | number; type: string }[];
};

/** Real distances at a made-up place, written by scripts/scramble-region.mjs. Gitignored, so usually absent. */
let scrambled: Region | undefined;
try {
  scrambled = require('./region.local.json') as Region;
} catch {
  // The seeded region is enough.
}
export const hasScrambled = scrambled != null;

/** MapLibre counts zoom on 512 px tiles, OpenLayers and the shared rules on 256 px ones. */
export const toNative = (zoom: number) => zoom - 1;
export const toShared = (zoom: number) => zoom + 1;

// Every ramp in fade.ts ends at one of a shape's own zooms and lasts SWAP_ZOOMS, so these stops reproduce it exactly.
const stopsOf = ({ fullFrom, handover = 0, previewFrom = 0 }: Zooms) =>
  [...new Set([0, fullFrom, handover, previewFrom].flatMap((zoom) => [Math.max(0, zoom - SWAP_ZOOMS), zoom]))].sort((a, b) => a - b);

export interface Shape {
  blocks: LonLat[];
  centre: LonLat;
  count: number;
  grades: Map<number, number>;
  id: number;
  image: string;
  kind: MarkerKind;
  name: string;
  /** When the marker and name draw. Later than `zooms` for a block without room, which is a dot until then. */
  shown: Zooms;
  /** Drawn into a block's image. As map text it would show through the markers that cover the block. */
  text: string;
  zooms: Zooms;
}

/** For one band's layer. Outputs read from features would be sampled at whole zooms only, stretching a swap to a level. */
export const fadeExpression = (element: FadedElement, zooms: Zooms, times = 1) =>
  [
    'interpolate', ['linear'], ['zoom'],
    ...stopsOf(zooms).flatMap((zoom) => [toNative(zoom), times * fade(element, zoom, zooms)]),
  ] as never;

export const centroid = (points: LonLat[]): LonLat => [
  points.reduce((sum, p) => sum + p[0], 0) / points.length,
  points.reduce((sum, p) => sum + p[1], 0) / points.length,
];

/** `crowded` gives the same region the zooms of a crowded one, to exercise the handover at 13. */
export function buildShapes(crowded: boolean, real: boolean): Shape[] {
  const region: Region = (real && scrambled) || seeded;
  const sectorZooms = crowded ? CROWDED_SECTOR_ZOOMS : SECTOR_ZOOMS;
  const areas = region.areas.map((area): Shape => {
    const sectors = region.areas.filter((a) => a.id === area.id || a.parent === area.id);
    const blocks = region.blocks.filter((b) => sectors.some((s) => s.id === b.area)).map((b) => b.at as LonLat);
    const grades = new Map<number, number>();
    let count = 0;
    for (const sector of sectors)
      for (const [grade, routes = 0] of Object.entries(sector.grades ?? {})) {
        count += routes;
        // 'none' counts routes without a grade; the donut draws them as its grey rest.
        if (grade !== 'none') grades.set(Number(grade), (grades.get(Number(grade)) ?? 0) + routes);
      }
    const zooms = area.type === 'sector' ? sectorZooms : crowded ? CROWDED_TOP_AND_USUAL_ZOOMS : AREA_ZOOMS;
    return {
      blocks,
      centre: centroid(blocks),
      count,
      grades,
      id: area.id,
      image: `area-${area.id}`,
      kind: area.type as 'area' | 'sector',
      name: area.name,
      text: '',
      shown: zooms,
      zooms,
    };
  });
  const point = { blocks: [], grades: new Map<number, number>() };
  const room = roomZooms(region.blocks.map((b) => ({ at: b.at as LonLat, count: b.routes, estimated: 'estimated' in b && b.estimated === true, id: b.id })));
  const blocks = region.blocks.map((b, i): Shape => ({
    ...point,
    centre: b.at as LonLat,
    count: b.routes,
    id: b.id,
    image: `block-${'estimated' in b && b.estimated ? '?' : b.routes}`,
    kind: 'block',
    name: b.name,
    text: 'estimated' in b && b.estimated ? '?' : String(b.routes),
    shown: { fullFrom: room[i] },
    zooms: blockZooms(sectorZooms, crowded),
  }));
  const parking = region.parking.map((p): Shape => ({
    ...point, centre: p.at as LonLat, count: 0, id: p.id, image: 'parking', kind: 'parking', name: 'Parking', text: '', shown: PARKING_ZOOMS, zooms: PARKING_ZOOMS,
  }));
  return [...areas, ...blocks, ...parking];
}

/** North-west and south-east corner of what selecting a shape must show: its whole outline, or its one point. */
export function cornersOf(shape: Shape): [LonLat, LonLat] {
  const ring = shape.blocks.length > 0 ? hullOf(shape.blocks, hullPad(shape.kind === 'sector' ? 'sector' : 'area')) : [shape.centre];
  const lngs = ring.map((p) => p[0]);
  const lats = ring.map((p) => p[1]);
  return [[Math.min(...lngs), Math.max(...lats)], [Math.max(...lngs), Math.min(...lats)]];
}

/** Shapes that fade alike share marker and label layers, which stop where their opacity reaches 0. */
export const bandOf = ({ kind, shown }: Shape) => `${kind}:${shown.fullFrom}:${shown.handover ?? ''}`;

const properties = (shape: Shape) => ({
  band: bandOf(shape),
  count: shape.count,
  image: shape.image,
  key: `${shape.kind}-${shape.id}`,
  kind: shape.kind,
  name: shape.name,
});

export const points = (shapes: Shape[]): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: shapes.map((s) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: s.centre }, properties: properties(s) })),
});

export const hulls = (shapes: Shape[]): GeoJSON.FeatureCollection => ({
  type: 'FeatureCollection',
  features: shapes
    .filter((s) => s.blocks.length > 0)
    .map((s) => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [hullOf(s.blocks, hullPad(s.kind === 'sector' ? 'sector' : 'area'))] }, properties: properties(s) })),
});
