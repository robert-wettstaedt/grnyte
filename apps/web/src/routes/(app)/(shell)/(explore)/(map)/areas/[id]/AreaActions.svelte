<script lang="ts">
  import { resolve } from '$app/paths'
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import ActionBar, { ACTION_TOOL, ACTION_TOOL_LABEL } from '$lib/components/overlay/ActionBar.svelte'
  import MoreMenu from '$lib/components/overlay/MoreMenu.svelte'
  import { uploaded } from '$lib/entities/device/deviceId.svelte'
  import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
  import { deleteArea, restoreArea } from '$lib/entities/guidebook/area/write/writes'
  import LocationLine from '$lib/entities/guidebook/attributes/forecast/pill/LocationLine.svelte'
  import type { DistanceState } from '$lib/entities/guidebook/attributes/geolocation/model/distance.svelte'
  import MergeSheet from '$lib/entities/guidebook/merge/combine/MergeSheet.svelte'
  import { areaSide } from '$lib/entities/guidebook/merge/model/sides'
  import MoveSheet from '$lib/entities/guidebook/merge/move/MoveSheet.svelte'
  import { RestructureSheets } from '$lib/entities/guidebook/merge/picker/restructure.svelte'
  import RestructureRows from '$lib/entities/guidebook/merge/picker/RestructureRows.svelte'
  import type { SaveState } from '$lib/entities/logbook/favorite/write/save.svelte'
  import { createRemovalChoice } from '$lib/entities/moderation/moderation/decision/choice.svelte'
  import RemovalChoice from '$lib/entities/moderation/moderation/decision/RemovalChoice.svelte'
  import ReportRow from '$lib/entities/moderation/report/triage/ReportRow.svelte'
  import type { Coords } from '$lib/map/base/map'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { withUndo } from '$lib/ui/context/toast/toast'
  import {
    canAddArea,
    canAddBlock,
    canAddParking,
    canDeleteArea,
    canEditArea,
  } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { canReport } from '@grnyte/shared/entities/moderation/report/permissions'
  import EntityTools from '../../EntityTools.svelte'

  interface Props {
    area: AreaDetail
    /** Blocks beneath this sector, for the reorder row's gate. */
    blockCount: number
    /** Where to drive, resolved by the page from parking or the block centroid. */
    destination: Coords | undefined
    /** No parking, and the blocks whose centroid stands in for it have not all arrived. */
    locating: boolean
    location: DistanceState
    save: SaveState
  }

  const { area, blockCount, destination, locating, location, save }: Props = $props()
  // Made on this device and not uploaded yet: what needs the server's copy waits.
  const waiting = $derived(!uploaded(area))
  const global = getGlobalState()
  const reportable = $derived(
    canReport(global.userRegions, global.user?.id, { authorFk: area.createdBy, regionFk: area.regionFk }),
  )

  const canEdit = $derived(canEditArea(global.userRegions, area))
  const canDelete = $derived(canDeleteArea(global.userRegions, global.user?.id, area))
  const canAddAreaHere = $derived(canAddArea(global.userRegions, area))
  const canAddBlockHere = $derived(canAddBlock(global.userRegions, area))
  const canAddParkingHere = $derived(canAddParking(global.userRegions, area))

  // The add section has at least one available action. Every manage row needs `canEdit`, so that
  // flag heads the section directly rather than through a wider gate that could head no rows.
  const showAdd = $derived(canAddAreaHere || canAddBlockHere || canAddParkingHere)

  const parkingHref = $derived(resolve('/(app)/areas/[id]/parking/edit', { id: String(area.id) }))

  // The level's main child leads the action row. A null-typed area is excluded: it is
  // always empty, so `AreaEmpty` already offers both adds.
  const create = $derived.by(() => {
    if (area.type === 'sector' && canAddBlockHere) {
      return { href: resolve('/(app)/areas/[id]/blocks/add', { id: String(area.id) }), label: m.common_block() }
    }
    if (area.type === 'area' && canAddAreaHere) {
      return { href: resolve('/(app)/areas/[id]/add', { id: String(area.id) }), label: m.common_area() }
    }
    return undefined
  })

  // Only a sector has a location. While locating it claims nothing; a "no location" line then slides
  // in above the bar, a deliberate exception: holding it would collapse for most sectors.
  const place = $derived(
    area.type === 'sector'
      ? {
          distance: location.distance,
          href: destination == null && canAddParkingHere && !waiting ? parkingHref : undefined,
          isHere: location.isHere,
          pin: destination == null && !locating ? ('missing' as const) : ('set' as const),
        }
      : undefined,
  )

  const onDelete = () =>
    withUndo(deleteArea(area), {
      message: m.areas_deleted(),
      onUndo: restoreArea,
    })

  const choice = createRemovalChoice(() => area.regionFk, onDelete)

  const sheets = new RestructureSheets()
</script>

<div>
  <LocationLine id={area.id} kind="area" location={place} regionFk={area.regionFk} />

  <ActionBar>
    <!-- A square, not the labelled `cta` slot: six actions only clear a 360px row as squares. -->
    {#if create != null}
      <a class={[ACTION_TOOL, 'preset-tonal-primary']} href={create.href}>
        <Icon name="plus" size={19} />
        <span class={ACTION_TOOL_LABEL}>{create.label}</span>
      </a>
    {/if}

    <EntityTools {destination} {save} shareText={area.name} {waiting} />

    {#if showAdd || canEdit || canDelete || reportable}
      <MoreMenu manage={showAdd || canEdit || canDelete} title={area.name}>
        {#snippet children(close)}
          {#if showAdd}
            <h3 class="text-surface-500 px-1 pt-1 pb-1 text-xs font-bold tracking-wider uppercase">{m.common_add()}</h3>

            {#if canAddAreaHere}
              <MenuRow
                accent
                href={resolve('/(app)/areas/[id]/add', { id: String(area.id) })}
                icon="area"
                label={m.areas_addArea()}
                onclick={close}
              />
            {/if}

            {#if canAddBlockHere}
              <MenuRow
                accent
                href={resolve('/(app)/areas/[id]/blocks/add', { id: String(area.id) })}
                icon="block"
                label={m.blocks_addBlock()}
                onclick={close}
              />
            {/if}

            {#if canAddParkingHere}
              <MenuRow
                accent
                href={parkingHref}
                icon="parking"
                label={m.areas_addParkingLocation()}
                onclick={close}
                {waiting}
              />
            {/if}
          {/if}

          {#if canEdit}
            <h3 class="text-surface-500 px-1 pt-4 pb-1 text-xs font-bold tracking-wider uppercase">
              {m.areas_manage()}
            </h3>

            <MenuRow
              href={resolve('/(app)/areas/[id]/edit', { id: String(area.id) })}
              icon="edit"
              label={m.common_edit()}
              onclick={close}
            />

            {#if blockCount > 1}
              <MenuRow
                href={resolve('/(app)/areas/[id]/blocks/order', { id: String(area.id) })}
                icon="grip-vertical"
                label={m.blocks_order_title()}
                onclick={close}
              />
            {/if}
          {/if}

          <RestructureRows
            canMerge={canDelete}
            canMove={canEdit}
            {close}
            deleteIcon="map-pin-x"
            deleteLabel={m.areas_delete()}
            ondelete={() => void choice.start()}
            onmerge={sheets.merge}
            onmove={sheets.move}
          />

          {#if reportable}
            <ReportRow {waiting} id={area.id} kind="area" onclick={close} />
          {/if}
        {/snippet}
      </MoreMenu>
    {/if}
  </ActionBar>
</div>

{#if sheets.used.merge}
  <MergeSheet bind:open={sheets.merging} kind="areas" source={areaSide(area)} />
{/if}

{#if sheets.used.move}
  <MoveSheet
    bind:open={sheets.moving}
    from={area.parentFk ?? null}
    ids={[area.id]}
    kind="areas"
    name={area.name}
    regionFk={area.regionFk}
  />
{/if}

<RemovalChoice bind:open={choice.open} id={area.id} kind="area" ontidy={onDelete} title={area.name} />
