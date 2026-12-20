<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import ConflictFrame from '$lib/components/forms/fields/conflict/ConflictFrame.svelte'
  import {
    conflictAuthor,
    theirsLabel,
    type ConflictSide,
    type ConflictView,
  } from '$lib/components/forms/seed/conflicts.svelte'
  import Map from '$lib/map/base/Map.svelte'
  import type { MapData } from '$lib/map/base/types'
  import { pickerMapProps } from '$lib/map/picker/pickerMapProps'
  import { m } from '$lib/paraglide/messages'
  import { Switch } from '@skeletonlabs/skeleton-svelte'
  import { pinFrame } from './pinFrame'

  type Coords = { lat: number; long: number }

  // The block's location as a form field: a recommended-but-optional control that is
  // either an empty state (pin via current location / map) or a located preview card
  // (adjust / remove). Purely presentational: the parent owns the location + actions.
  interface Props {
    /** A pin conflict: the side shown, and the other side's pin drawn dashed beside it. */
    conflict?: { other: Coords | null; side: ConflictSide }
    /** Someone else moved the pin meanwhile: the note and switch on the label row. */
    conflictView?: ConflictView
    /** The pin is a rough guess ("?" on the map), not a confirmed spot. */
    estimated: boolean
    /** Device-location request in flight (drives the button spinner). */
    locating: boolean
    location: Coords | null
    /** Map layers for the located-state preview. */
    mapData: MapData
    onEstimatedChange: (estimated: boolean) => void
    /** Open the picker: both "Choose on map" (empty) and "Adjust" (located). */
    onPickLocation: () => void
    onRemove: () => void
    onUseCurrentLocation: () => void
  }

  const {
    conflict,
    conflictView,
    estimated,
    locating,
    location,
    mapData,
    onEstimatedChange,
    onPickLocation,
    onRemove,
    onUseCurrentLocation,
  }: Props = $props()

  const frame = $derived(location == null ? undefined : pinFrame(location, conflict?.other))
  const who = conflictAuthor(() => conflictView)
  const sideLabel = (side: ConflictSide) => (side === 'mine' ? m.queued_mine() : theirsLabel(who.author, who.you))
  const shift = ([x, y]: readonly number[]) => `translate(calc(-50% + ${x}px), calc(-100% + ${y}px))`

  const formatCoord = (c: Coords): string =>
    `${Math.abs(c.lat).toFixed(5)}°${c.lat >= 0 ? 'N' : 'S'}  ·  ${Math.abs(c.long).toFixed(5)}°${c.long >= 0 ? 'E' : 'W'}`
</script>

{#snippet header()}
  <!-- Not a labelable input, so this mirrors the real field label from
       FieldWrapper (semibold) instead of inventing its own style. -->
  <div class="text-surface-700-300 flex items-center gap-2 text-sm font-semibold">
    {m.common_location()}

    <span
      class="bg-primary-500/15 text-primary-400 inline-flex h-5 items-center gap-1 rounded-full px-2 text-[10.5px] font-bold tracking-[0.03em] uppercase"
    >
      <Icon name="navigation" size={11} />
      {m.common_recommended()}
    </span>
  </div>
{/snippet}

<ConflictFrame class="space-y-2.5" conflict={conflictView} {header}>
  {#if location == null}
    <div
      class="border-surface-300-700 bg-surface-100-900 flex flex-col items-center rounded-2xl border border-dashed px-4 py-5 text-center"
    >
      <span class="bg-primary-500/15 text-primary-400 mb-3 flex size-14 items-center justify-center rounded-2xl">
        <Icon name="map-pin" size={26} />
      </span>

      <div class="mb-1.5 text-base font-bold tracking-tight">{m.blocks_add_locationTitle()}</div>

      <p class="text-surface-600-400 mb-4 max-w-64 text-sm leading-relaxed">{m.blocks_add_locationBody()}</p>

      <button
        class="btn preset-filled-primary-500 h-12 w-full rounded-xl text-base font-bold shadow-[0_8px_20px_-10px_var(--color-primary-500)]"
        disabled={locating}
        onclick={onUseCurrentLocation}
        type="button"
      >
        <span class="inline-flex size-4.75 flex-none items-center justify-center">
          {#if locating}
            <LoadingIndicator size="19px" />
          {:else}
            <Icon name="locate" size={19} />
          {/if}
        </span>
        {locating ? m.blocks_add_locating() : m.blocks_add_useCurrentLocation()}
      </button>

      <button
        class="btn border-surface-300-700 text-surface-950-50 hover:bg-surface-200-800 mt-2.5 h-12 w-full rounded-xl border bg-transparent text-base font-semibold"
        onclick={onPickLocation}
        type="button"
      >
        <Icon name="map-pin" size={18} />
        {m.blocks_add_chooseOnMap()}
      </button>
    </div>
    <p class="text-surface-500 px-0.5 text-xs leading-relaxed">{m.blocks_add_locationNote()}</p>
  {:else}
    <div class="border-surface-200-800 bg-surface-100-900 overflow-hidden rounded-2xl border">
      <div class="relative isolate h-36">
        <Map
          {...pickerMapProps(mapData)}
          static
          focus={{ center: [frame!.center.lat, frame!.center.long], zoom: frame!.zoom }}
          pickMode
        />

        <div
          class="text-primary-500 pointer-events-none absolute top-1/2 left-1/2 z-20 flex flex-col items-center drop-shadow"
          style:transform={shift(frame!.offset)}
        >
          {#if conflict}
            <span class="bg-primary-500 text-primary-contrast-500 mb-0.5 rounded px-1.5 text-[10px] font-bold">
              {sideLabel(conflict.side)}
            </span>
          {/if}
          <Icon name="map-pin" size={30} fill="currentColor" />
        </div>

        {#if conflict && frame?.otherOffset}
          <!-- The other version: a dashed outline pin, filled so map markers do not show through it. -->
          <div
            class="text-surface-700-300 pointer-events-none absolute top-1/2 left-1/2 z-20 flex flex-col items-center drop-shadow [&_svg]:[stroke-dasharray:3_2]"
            style:transform={shift(frame.otherOffset)}
          >
            <span class="bg-surface-100-900 mb-0.5 rounded px-1.5 text-[10px] font-bold">
              {sideLabel(conflict.side === 'mine' ? 'theirs' : 'mine')}
            </span>
            <Icon class="fill-surface-50-950" name="map-pin" size={30} />
          </div>
        {/if}

        <div
          class="bg-surface-100-900/90 border-surface-300-700 text-success-600-400 absolute top-2.5 right-2.5 z-20 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-bold backdrop-blur"
        >
          <Icon name="check" size={13} />
          {m.blocks_add_located()}
        </div>
      </div>

      <div class="flex items-center gap-3 p-3">
        <span class="bg-primary-500/15 text-primary-400 flex size-9 flex-none items-center justify-center rounded-lg">
          <Icon name="map-pin" size={17} />
        </span>

        <div class="min-w-0 flex-1">
          <div class="text-sm font-bold tracking-tight">{m.blocks_add_locationSet()}</div>
          <div class="text-surface-600-400 truncate font-mono text-[11.5px] font-semibold">{formatCoord(location)}</div>
        </div>

        <button class="btn preset-tonal-surface flex-none" onclick={onPickLocation} type="button">
          <Icon name="edit" size={14} />
          {m.common_adjust()}
        </button>
      </div>

      <Switch
        checked={estimated}
        class="border-surface-200-800 flex w-full justify-between gap-3 border-t px-3 py-3"
        onCheckedChange={(details) => onEstimatedChange(details.checked)}
      >
        <Switch.Label class="min-w-0">
          <span class="block text-sm font-semibold">{m.blocks_add_estimatedLabel()}</span>
          <span class="text-surface-600-400 block text-xs leading-relaxed">{m.blocks_add_estimatedHint()}</span>
        </Switch.Label>
        <Switch.Control class="flex-none">
          <Switch.Thumb />
        </Switch.Control>
        <Switch.HiddenInput />
      </Switch>

      <button
        class="border-surface-200-800 text-error-500 hover:bg-error-500/10 flex w-full items-center justify-center gap-2 border-t py-3 text-sm font-semibold"
        onclick={onRemove}
        type="button"
      >
        <Icon name="map-pin-x" size={15} />
        {m.blocks_add_removeLocation()}
      </button>
    </div>
  {/if}
</ConflictFrame>
