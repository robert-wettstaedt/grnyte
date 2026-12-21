<!--
  A non-interactive map thumbnail: OSM raster tiles as plain `<img>` tags with pins positioned
  on top. Deliberately not an OpenLayers instance: a feed card that opens with five location
  changes would otherwise spin up five maps, each with its own canvas, for a picture nobody
  pans. The view fits every point it is given.
-->
<script lang="ts" module>
  import type { Coords } from './map'

  export interface StaticMapPoint extends Coords {
    /** A rough pin (EXIF backfill, or flagged approximate by its author), drawn with a "?". */
    estimated?: boolean
    kind: 'block' | 'parking'
    /** `from` is where a pin used to be, `gone` one that has been removed entirely. */
    variant?: 'from' | 'gone' | 'pin'
  }
</script>

<script lang="ts">
  import MapCredit from '$lib/map/layers/MapCredit.svelte'
  import { m } from '$lib/paraglide/messages'
  import { APPROACH_COLOR, osmTileUrl, pointPx, TILE_SIZE, tileView } from '../layers/tiles'
  import { blockMarkerSvg, parkingMarkerSvg, svgUri } from '../markers/svg'
  import { mapTheme } from '../markers/theme'

  const GONE_COLOR = '#dc2626'

  interface Props {
    class?: string
    height?: number
    /** Announced to screen readers, which cannot read the tiles. */
    label?: string
    /** Approach paths, drawn as solid lines. The view fits these as well as the pins: a path
     *  cropped at the edge says less about the walk in than no path at all. */
    paths?: Coords[][]
    points: StaticMapPoint[]
    width?: number
  }

  const { class: className, height = 135, label, paths = [], points, width = 240 }: Props = $props()

  const view = $derived(tileView([...points, ...paths.flat()], width, height))
  const placed = $derived(points.map((point) => ({ ...point, ...pointPx(point, view) })))
  // The map's own markers, so a card reads like the place it is about. A removed pin keeps its shape and turns red.
  const markerSrc = ({ estimated, kind, variant }: StaticMapPoint) => {
    const theme = { ...mapTheme(), ...(variant === 'gone' && { block: GONE_COLOR, parking: GONE_COLOR }) }
    return svgUri(kind === 'parking' ? parkingMarkerSvg(theme) : blockMarkerSvg(estimated ? '?' : '', theme))
  }
  const lines = $derived(
    paths.flatMap((path) => {
      const drawn = path.map((point) => pointPx(point, view))
      // One point is not a line, and `polyline` would render it as nothing anyway.
      return drawn.length < 2 ? [] : [drawn.map(({ left, top }) => `${left},${top}`).join(' ')]
    }),
  )

  // Tiles are the one part that talks to the network. If they cannot be reached the caller's
  // caption still says what happened, so the thumbnail removes itself rather than showing a hole.
  let failed = $state(false)
</script>

{#if !failed}
  <div
    class={['border-surface-200-800 relative max-w-full overflow-hidden rounded-lg border', className]}
    style="width: {width}px; height: {height}px"
    role="img"
    aria-label={label ?? m.map_thumbnailLabel()}
  >
    <!-- Only the raster tiles inverted in dark mode, so the pins keep their colors. Mirrors
         the treatment the full map gives its OSM layer. -->
    <div class="tiles absolute inset-0">
      {#each view.tiles as tile (tile.key)}
        <!-- Deliberately no `crossorigin`, so these stay `no-cors` and their responses opaque.
             The worker will not store an opaque response (it cannot read one, so it cannot tell a
             map from OSM's rate-limit tile, and browsers pad it to several MB against the origin's
             quota), which costs these thumbnails nothing: a tile the map layer already cached is
             served from there, and `onerror` below is fatal to the whole thumbnail, so a network
             that strips `access-control-allow-origin` would take the pins and the attribution with
             it. -->
        <img
          alt=""
          class="absolute max-w-none"
          draggable="false"
          height={TILE_SIZE}
          loading="lazy"
          onerror={() => (failed = true)}
          src={osmTileUrl(view.zoom, tile.x, tile.y)}
          style="left: {tile.left}px; top: {tile.top}px"
          width={TILE_SIZE}
        />
      {/each}
    </div>

    {#if placed.length === 2 || lines.length > 0}
      <svg class="text-primary-500 pointer-events-none absolute inset-0" {height} {width} aria-hidden="true">
        <!-- Two pins are a before and an after, so the eye needs the line between them. -->
        {#if placed.length === 2}
          <line
            stroke="currentColor"
            stroke-dasharray="4 3"
            stroke-width="2"
            x1={placed[0].left}
            x2={placed[1].left}
            y1={placed[0].top}
            y2={placed[1].top}
          />
        {/if}

        <!-- The blue `createPathLayer` draws on the real map, so an approach reads as the same
             thing in the thumbnail as it does when the reader opens it. Solid, which is what
             keeps it apart from the dashed line above. -->
        {#each lines as line, index (index)}
          <polyline
            fill="none"
            points={line}
            stroke={APPROACH_COLOR}
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2.5"
          />
        {/each}
      </svg>
    {/if}

    {#each placed as point, index (index)}
      <img
        alt=""
        class={['absolute max-w-none -translate-x-1/2 -translate-y-1/2', point.variant === 'from' && 'opacity-50']}
        draggable="false"
        src={markerSrc(point)}
        style="left: {point.left}px; top: {point.top}px"
      />
    {/each}

    <MapCredit />
  </div>
{/if}

<style>
  :global(.dark) .tiles {
    filter: invert(1) hue-rotate(180deg) saturate(0.4) brightness(0.9) contrast(0.95);
  }
</style>
