import { fade, type Zooms } from '@grnyte/shared/map/markers/fade'
import { HULL_TINT_OPACITY, PREVIEW_OPACITY, SHADOW_WIDTH, type MapTheme } from '@grnyte/shared/map/markers/look'
import { markerZooms } from '@grnyte/shared/map/markers/tap'
import { GeoJSONSource } from '@maplibre/maplibre-react-native'
import { opacityOf, RESTING, TURNS, type Fading } from '../fading/stages'
import { expression, filterOf, onZoom, openAmong, othersIn, toNative, without, type Open } from '../layout/bands'
import { bareFrom, type FadingBands, type LayerPlan } from '../layout/features'
import type { Place } from '../places/places'
import { over } from './stack'
import { StillLayer } from './StillLayer'

const HULL_SHADOW_OPACITY = 0.22

interface OutlineLook {
  bands: FadingBands
  fading: Fading
  open?: Open
  theme: MapTheme
}

/** The tint and line of every area and sector but the open one. */
export function outlineLayers({ hulls }: LayerPlan, { bands, fading, open, theme }: OutlineLook) {
  /** An outline has a set of layers for good, and one for each part and turn that fades. */
  const hullParts = (band: string) => [
    { by: 'steady', duration: 0, opacity: 1 },
    ...TURNS.map(({ of, part }) => ({
      ...(bands.band.has(band) ? opacityOf(fading, part, of) : RESTING[part]),
      by: `${part}-${of}`,
    })),
  ]
  const drawnBy = (by: string, filter: unknown) => filterOf(['all', ['==', ['get', 'fades'], by], filter])
  // An outline under its own marker is a line nobody can place: it waits until it is larger, or the marker is gone.
  const bare = (band: string, { fullFrom }: Zooms) =>
    without(openAmong('band', band, open), ['all', ['==', ['get', 'band'], band], showsBare(fullFrom)])
  return [
    ...hulls.flatMap(({ band, kind, zooms }) =>
      hullParts(band).map(({ by, duration, opacity }) => (
        <StillLayer
          beforeId={over('tint', kind)}
          filter={drawnBy(by, othersIn('band', band, open))}
          id={`tint-${band}-${by}`}
          key={`tint-${band}-${by}`}
          paint={{
            'fill-color': theme.hullTint,
            'fill-opacity': expression(onZoom(zooms, (z) => opacity * HULL_TINT_OPACITY * fade('tint', z, zooms))),
            'fill-opacity-transition': { delay: 0, duration },
          }}
          type="fill"
        />
      )),
    ),
    ...hulls.flatMap(({ band, kind, lone, zooms }) => {
      // An outline says which blocks belong together: around one spot it goes with its tint.
      const full = (z: number) => fade(lone ? 'tint' : 'outline', z, zooms)
      const line = (z: number) => full(z) + PREVIEW_OPACITY * fade('preview', z, zooms)
      const width = (z: number) => 1 + 0.25 * full(z)
      return hullParts(band).flatMap(({ by, duration, opacity }) => [
        // A source takes elements only: no `false` among its layers.
        ...(theme.shadow == null
          ? []
          : [
              <StillLayer
                beforeId={over('outline', kind)}
                filter={drawnBy(by, bare(band, zooms))}
                id={`outline-shadow-${band}-${by}`}
                key={`outline-shadow-${band}-${by}`}
                layout={{ 'line-join': 'bevel' }}
                paint={{
                  'line-color': theme.shadow,
                  'line-opacity': expression(onZoom(zooms, (z) => opacity * HULL_SHADOW_OPACITY * full(z))),
                  'line-opacity-transition': { delay: 0, duration },
                  'line-width': expression(onZoom(zooms, (z) => width(z) + SHADOW_WIDTH)),
                }}
                type="line"
              />,
            ]),
        <StillLayer
          beforeId={over('outline', kind)}
          filter={drawnBy(by, bare(band, zooms))}
          id={`outline-${band}-${by}`}
          key={`outline-${band}-${by}`}
          // Round corners look the same this thin, and cost a phone's graphics chip twice as much.
          layout={{ 'line-join': 'bevel' }}
          paint={{
            'line-color': theme.hullOutline,
            'line-opacity': expression(onZoom(zooms, (z) => opacity * line(z))),
            'line-opacity-transition': { delay: 0, duration },
            'line-width': expression(onZoom(zooms, width)),
          }}
          type="line"
        />,
      ])
    }),
  ]
}

/** The open area's or sector's outline. */
export function SelectedOutline({ place, primary, theme }: { place?: Place; primary: string; theme: MapTheme }) {
  const open = place == null ? undefined : markerZooms(place, place.key)
  return (
    <GeoJSONSource data={openOutline(place)} id="selected-hull">
      <StillLayer
        beforeId={over('open')}
        id="selected-tint"
        paint={{
          'fill-color': theme.hullTint,
          'fill-opacity': expression(open == null ? 0 : onZoom(open, (z) => HULL_TINT_OPACITY * fade('tint', z, open))),
        }}
        type="fill"
      />
      <StillLayer
        beforeId={over('open')}
        filter={showsBare(open?.fullFrom ?? 0)}
        id="selected-outline"
        paint={{ 'line-color': primary, 'line-width': 2.5 }}
        type="line"
      />
    </GeoJSONSource>
  )
}

/** Holds for an outline before its marker is in full view, and from its `bare` zoom on. A filter sees whole zooms. */
const showsBare = (fullFrom: number) =>
  filterOf(['any', ['<', ['zoom'], toNative(fullFrom)], ['>=', ['zoom'], ['-', ['coalesce', ['get', 'bare'], 0], 1]]])

/** The open area's or sector's outline, or nothing. */
const openOutline = (place?: Place): GeoJSON.FeatureCollection => ({
  features:
    place?.hull == null
      ? []
      : [
          {
            geometry: { coordinates: [place.hull], type: 'Polygon' },
            properties: { bare: bareFrom(place, markerZooms(place, place.key)) },
            type: 'Feature',
          },
        ],
  type: 'FeatureCollection',
})
