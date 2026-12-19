<script lang="ts">
  import { resolve } from '$app/paths'
  import ActionBar from '$lib/components/ActionBar/ActionBar.svelte'
  import DirectionsButton from '$lib/components/DirectionsButton/DirectionsButton.svelte'
  import MergeSheet from '$lib/components/GuidebookPicker/MergeSheet.svelte'
  import MoveSheet from '$lib/components/GuidebookPicker/MoveSheet.svelte'
  import { RestructureSheets } from '$lib/components/GuidebookPicker/restructure.svelte'
  import RestructureRows from '$lib/components/GuidebookPicker/RestructureRows.svelte'
  import MenuRow from '$lib/components/MenuRow/MenuRow.svelte'
  import MoreMenu from '$lib/components/MoreMenu/MoreMenu.svelte'
  import SaveButton from '$lib/components/SaveButton/SaveButton.svelte'
  import ShareButton from '$lib/components/ShareButton/ShareButton.svelte'
  import ShowOnMapButton from '$lib/components/ShowOnMapButton/ShowOnMapButton.svelte'
  import type { BlockDetail } from '$lib/entities/block/dto'
  import { blockGeolocationStatus, blockRepairHref } from '$lib/entities/block/geolocation'
  import { canEditBlock } from '$lib/entities/block/permissions'
  import { uploaded } from '$lib/entities/deviceId.svelte'
  import type { SaveState } from '$lib/entities/favorite/save.svelte'
  import type { DistanceState } from '$lib/entities/geolocation/distance.svelte'
  import GeolocationMeta from '$lib/entities/geolocation/GeolocationMeta.svelte'
  import { entityHref } from '$lib/entities/href'
  import { routeSide } from '$lib/entities/merge/sides'
  import { createRemovalChoice } from '$lib/entities/moderation/choice.svelte'
  import RemovalChoice from '$lib/entities/moderation/RemovalChoice.svelte'
  import { canReport } from '$lib/entities/report/permissions'
  import ReportRow from '$lib/entities/report/ReportRow.svelte'
  import type { RouteDetail } from '$lib/entities/route/dto'
  import { canDeleteRoute, canEditRoute } from '$lib/entities/route/permissions'
  import { waitForRoute } from '$lib/entities/route/resources.svelte'
  import { deleteRoute, restoreRoute } from '$lib/entities/route/writes'
  import { canEditTopo } from '$lib/entities/topo/permissions'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/state/global.svelte'
  import { withUndo } from '$lib/state/toast/toast'

  /** No labelled action: "Log ascent" is the page's primary action and lives in the sticky footer. */
  interface Props {
    /** The block the route sits on: its pin is the directions target. */
    block: BlockDetail | undefined
    location: DistanceState
    route: RouteDetail
    save: SaveState
  }

  const { block, location, route, save }: Props = $props()
  // Made on this device and not uploaded yet: what needs the server's copy waits.
  const waiting = $derived(!uploaded(route))
  const global = getGlobalState()
  const reportable = $derived(
    canReport(global.userRegions, global.user?.id, { authorFk: route.createdBy, regionFk: route.regionFk }),
  )

  const canEdit = $derived(canEditRoute(global.userRegions, route))
  const canDelete = $derived(canDeleteRoute(global.userRegions, global.user?.id, route))
  const canEditTopos = $derived(canEditTopo(global.userRegions, route))

  // Opens the topo editor with this route's line selected (or a fresh line armed if it
  // isn't drawn on any of the block's topos yet).
  const editLineHref = $derived(
    `${resolve('/(app)/blocks/[id]/topos/edit', { id: String(route.blockFk) })}?route=${route.id}`,
  )

  // Drive to the route's block, when it has a pin.
  const destination = $derived(
    block?.geolocation == null ? undefined : { lat: block.geolocation.lat, long: block.geolocation.long },
  )

  // 'set' while the block loads, so the line stays empty instead of claiming a missing pin.
  const pin = $derived(block == null ? 'set' : blockGeolocationStatus(block))

  // The pin belongs to the block, so the repair does too.
  const repairHref = $derived(
    block == null ? undefined : blockRepairHref(block, canEditBlock(global.userRegions, block)),
  )

  const onDelete = () =>
    withUndo(deleteRoute(route), {
      message: m.routes_deleted(),
      onUndo: restoreRoute,
      waitFor: (data) => waitForRoute(data.routeId),
    })

  const choice = createRemovalChoice(() => route.regionFk, onDelete)

  const sheets = new RestructureSheets()
</script>

<div>
  <GeolocationMeta distance={location.distance} href={repairHref} isHere={location.isHere} {pin} />

  <ActionBar>
    <!-- The block's sheet frames it, so Show is just the way there; Back returns here. -->
    <ShowOnMapButton href={entityHref('blocks', route.blockFk)} shown={destination != null} />

    <DirectionsButton {destination} />

    <SaveButton count={save.count} ontoggle={save.toggle} pending={save.pending} saved={save.saved} />

    <ShareButton text={route.name} {waiting} />

    {#if canEdit || canDelete || canEditTopos || reportable}
      <MoreMenu manage={canEdit || canDelete || canEditTopos} panel={false} title={route.name}>
        {#snippet children(close)}
          {#if canEdit || canDelete || canEditTopos}
            <h3 class="text-surface-500 px-1 pt-1 pb-1 text-xs font-bold tracking-wider uppercase">
              {m.areas_manage()}
            </h3>
          {/if}

          {#if canEdit}
            <MenuRow
              href={resolve('/(app)/routes/[id]/edit', { id: String(route.id) })}
              icon="edit"
              label={m.common_edit()}
              onclick={close}
            />
          {/if}

          {#if canEditTopos}
            <MenuRow href={editLineHref} icon="route" label={m.topos_editLine()} onclick={close} />
          {/if}

          <RestructureRows
            {waiting}
            canMerge={canDelete}
            canMove={canEdit}
            {close}
            deleteIcon="trash"
            deleteLabel={m.routes_delete()}
            ondelete={() => void choice.start()}
            onmerge={sheets.merge}
            onmove={sheets.move}
          />

          {#if reportable}
            <ReportRow {waiting} id={route.id} kind="route" onclick={close} />
          {/if}
        {/snippet}
      </MoreMenu>
    {/if}
  </ActionBar>
</div>

{#if sheets.used.merge}
  <MergeSheet bind:open={sheets.merging} kind="routes" source={routeSide(route)} sectorId={block?.areaFk} />
{/if}

{#if sheets.used.move}
  <MoveSheet
    bind:open={sheets.moving}
    from={route.blockFk}
    ids={[route.id]}
    kind="routes"
    name={route.name}
    regionFk={route.regionFk}
    topoLines={route.topoLines}
  />
{/if}

<RemovalChoice bind:open={choice.open} id={route.id} kind="route" ontidy={onDelete} title={route.name} />
