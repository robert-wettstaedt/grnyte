<script lang="ts">
  import { resolve } from '$app/paths'
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import ActionBar, { ACTION_TOOL, ACTION_TOOL_LABEL } from '$lib/components/overlay/ActionBar.svelte'
  import MoreMenu from '$lib/components/overlay/MoreMenu.svelte'
  import { uploaded } from '$lib/entities/device/deviceId.svelte'
  import type { DistanceState } from '$lib/entities/guidebook/attributes/geolocation/model/distance.svelte'
  import GeolocationMeta from '$lib/entities/guidebook/attributes/geolocation/model/GeolocationMeta.svelte'
  import { blockGeolocationStatus, blockRepairHref } from '$lib/entities/guidebook/block/geolocation/geolocation'
  import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
  import { canDeleteBlock, canEditBlock } from '$lib/entities/guidebook/block/model/permissions'
  import { waitForBlock } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { deleteBlock, restoreBlock } from '$lib/entities/guidebook/block/write/writes'
  import MergeSheet from '$lib/entities/guidebook/merge/combine/MergeSheet.svelte'
  import { blockSide } from '$lib/entities/guidebook/merge/model/sides'
  import MoveSheet from '$lib/entities/guidebook/merge/move/MoveSheet.svelte'
  import { RestructureSheets } from '$lib/entities/guidebook/merge/picker/restructure.svelte'
  import RestructureRows from '$lib/entities/guidebook/merge/picker/RestructureRows.svelte'
  import { canAddRoute } from '$lib/entities/guidebook/route/model/permissions'
  import { canEditTopo } from '$lib/entities/guidebook/topo/model/permissions'
  import type { SaveState } from '$lib/entities/logbook/favorite/write/save.svelte'
  import { createRemovalChoice } from '$lib/entities/moderation/moderation/decision/choice.svelte'
  import RemovalChoice from '$lib/entities/moderation/moderation/decision/RemovalChoice.svelte'
  import { canReport } from '$lib/entities/moderation/report/model/permissions'
  import ReportRow from '$lib/entities/moderation/report/triage/ReportRow.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { withUndo } from '$lib/ui/context/toast/toast'
  import EntityTools from '../../EntityTools.svelte'

  interface Props {
    block: BlockDetail
    location: DistanceState
    /** Routes on this block: with none, `BlockEmpty` already offers the add. */
    routeCount: number
    save: SaveState
  }

  const { block, location, routeCount, save }: Props = $props()
  // Made on this device and not uploaded yet: what needs the server's copy waits.
  const waiting = $derived(!uploaded(block))
  const global = getGlobalState()
  const reportable = $derived(
    canReport(global.userRegions, global.user?.id, { authorFk: block.createdBy, regionFk: block.regionFk }),
  )

  const canEdit = $derived(canEditBlock(global.userRegions, block))
  const canDelete = $derived(canDeleteBlock(global.userRegions, global.user?.id, block))
  const canAddRouteHere = $derived(canAddRoute(global.userRegions, block))
  const canEditTopos = $derived(canEditTopo(global.userRegions, block))

  // Drive straight to the block's own pin, when it has one.
  const destination = $derived(
    block.geolocation == null ? undefined : { lat: block.geolocation.lat, long: block.geolocation.long },
  )

  const editHref = $derived(resolve('/(app)/blocks/[id]/edit', { id: String(block.id) }))
  const moveHref = $derived(resolve('/(app)/blocks/[id]/move', { id: String(block.id) }))

  const pin = $derived(blockGeolocationStatus(block))
  const repairHref = $derived(blockRepairHref(block, canEdit))

  const onDelete = () =>
    withUndo(deleteBlock(block), {
      message: m.blocks_deleted(),
      onUndo: restoreBlock,
      waitFor: (data) => waitForBlock(data.blockId),
    })

  const choice = createRemovalChoice(() => block.regionFk, onDelete)

  const sheets = new RestructureSheets()
</script>

<div>
  <GeolocationMeta distance={location.distance} href={repairHref} isHere={location.isHere} {pin} />

  <ActionBar>
    <!-- A square, not the labelled `cta` slot: six actions only clear a 360px row as squares. -->
    {#if canAddRouteHere && routeCount > 0}
      <a
        class={[ACTION_TOOL, 'preset-tonal-primary']}
        href={resolve('/(app)/blocks/[id]/routes/add', { id: String(block.id) })}
      >
        <Icon name="plus" size={19} />
        <span class={ACTION_TOOL_LABEL}>{m.common_route()}</span>
      </a>
    {/if}

    <EntityTools {destination} {save} shareText={block.name} {waiting} />

    {#if canEdit || canDelete || canAddRouteHere || canEditTopos || reportable}
      <MoreMenu manage={canEdit || canDelete || canAddRouteHere || canEditTopos} title={block.name}>
        {#snippet children(close)}
          {#if canEdit || canDelete || canAddRouteHere || canEditTopos}
            <h3 class="text-surface-500 px-1 pt-1 pb-1 text-xs font-bold tracking-wider uppercase">
              {m.areas_manage()}
            </h3>
          {/if}

          {#if canAddRouteHere}
            <MenuRow
              href={resolve('/(app)/blocks/[id]/routes/add', { id: String(block.id) })}
              icon="route"
              label={m.routes_addRoute()}
              onclick={close}
            />
          {/if}

          {#if canEditTopos}
            <MenuRow
              href={resolve('/(app)/blocks/[id]/topos/edit', { id: String(block.id) })}
              icon="image"
              label={m.topos_editTopos()}
              onclick={close}
              {waiting}
            />
          {/if}

          {#if canEdit}
            <MenuRow href={editHref} icon="edit" label={m.common_edit()} onclick={close} />

            <MenuRow href={moveHref} icon="map-pin" label={m.blocks_move()} onclick={close} />
          {/if}

          <RestructureRows
            canMerge={canDelete}
            canMove={canEdit}
            {close}
            deleteIcon="map-pin-x"
            deleteLabel={m.blocks_delete()}
            ondelete={() => void choice.start()}
            onmerge={sheets.merge}
            onmove={sheets.move}
          />

          {#if reportable}
            <ReportRow {waiting} id={block.id} kind="block" onclick={close} />
          {/if}
        {/snippet}
      </MoreMenu>
    {/if}
  </ActionBar>
</div>

{#if sheets.used.merge}
  <MergeSheet bind:open={sheets.merging} kind="blocks" source={blockSide(block)} />
{/if}

{#if sheets.used.move}
  <MoveSheet
    bind:open={sheets.moving}
    from={block.areaFk}
    ids={[block.id]}
    kind="blocks"
    name={block.name}
    regionFk={block.regionFk}
  />
{/if}

<RemovalChoice bind:open={choice.open} id={block.id} kind="block" ontidy={onDelete} title={block.name} />
