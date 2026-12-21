import type { IconName } from '$lib/components/display/visual/Icon/icons'
import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
import type { Geolocation } from '$lib/entities/guidebook/attributes/geolocation/model/dto'
import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
import type { MapCameraClaim, MapFocus } from '@grnyte/shared/map/camera'
import type { Extent } from 'ol/extent.js'

export interface BlocksMapProps {
  /** Every area of the reader's regions, so a crowded region's far view can reach its root. */
  areas?: Pick<AreaDetail, 'areas' | 'id' | 'name' | 'parentFk' | 'type'>[]
  blocks: BlockDetail[]
  /** Claims the camera for the open route. Omitted by maps that `focus` alone drives. */
  cameraClaim?: MapCameraClaim | null
  /** Pixels to lift the control column, so it rides above a sheet that covers the map. The caller
   *  owns the sheet, so it owns this number. Null keeps the resting position. */
  controlsLift?: null | number
  /** Tap-to-add-waypoint mode (parking path drawing): a tap emits `onpathpoint` instead of navigating. */
  drawPath?: boolean
  focus?: MapFocus | null
  /** Per-block route counts keyed by grade id (`gradeFk`), feeding the area/sector donut markers. */
  gradeCountByBlock?: Map<number, Map<number, number>>
  lineStrings?: null | string[]
  /** Told before a tapped marker opens, and before the click reaches the document, where it would collapse the
   *  sheet. Returns what will cover the map then. */
  onfeatureopen?: (entity: MapEntity, id: number) => Covered
  /** Fired with the pressed `[lat, lng]` on touch long-press or mouse right-click
   *  (the quick-create entry point). Also suppresses the browser context menu. */
  onlongpress?: (point: [number, number]) => void
  /** Emits the tapped `[lat, lng]` while in `drawPath` mode. */
  onpathpoint?: (point: [number, number]) => void
  /** Every deliberate reader move, including the locate press. A picker marks itself edited from
   *  this instead of listing OpenLayers gestures. */
  onreadermove?: () => void
  onviewchange?: (view: { center: [number, number]; zoom: number }) => void
  parkingLocations?: Geolocation[]
  /** Path to draw as a dashed line, as `[lat, lng]` points. */
  pathLine?: [number, number][]
  /** When true, map features stop being clickable (used by the parking picker,
   *  which reads the map *center* rather than navigating to tapped features). */
  pickMode?: boolean
  routeCountByBlock?: Map<number, number>
  /** The open detail, highlighted above its neighbours. At most one is set. */
  selectedAreaId?: number
  selectedBlockId?: number
  selectedParkingId?: number
  /** A static thumbnail: hides control chrome and disables pan/zoom, so only `focus` drives the view. */
  static?: boolean
}

/** The map's edges that something else lies over, `[top, right, bottom, left]` in pixels. */
export type Covered = [number, number, number, number]

export interface LayerEntry {
  icon: IconName
  inView: boolean
  /** What the toggle acts on. Not the label: two regions may name one overlay differently, and two
   *  distinct overlays may share a name. */
  key: string
  label: string
  visible: boolean
}

export interface LayerView {
  extent: Extent
  zoom: number
}

/** The entities with a detail route under `(map)`, and so with a camera claim. */
export type MapEntity = 'areas' | 'blocks' | 'parking'

/** The marker layers toggle as one group. */
export const MARKERS_LAYER_KEY = 'markers'
export const OSM_LAYER_KEY = 'osm'

/** The map-data subset produced by `createExploreMapData`, spread into `<Map>`. */
export type MapData = Pick<
  BlocksMapProps,
  'areas' | 'blocks' | 'gradeCountByBlock' | 'lineStrings' | 'parkingLocations' | 'routeCountByBlock'
>
