<script lang="ts">
  import { resolve } from '$app/paths'
  import AreaRow from '$lib/components/display/entity/EntityRow/AreaRow.svelte'
  import BlockRow from '$lib/components/display/entity/EntityRow/BlockRow.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import Dialog from '$lib/components/overlay/Dialog.svelte'
  import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
  import { areaList } from '$lib/entities/guidebook/area/model/resources.svelte'
  import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
  import { blockList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { routesByIds } from '$lib/entities/guidebook/route/model/resources.svelte'
  import type { AscentType } from '$lib/entities/logbook/ascent/model/dto'
  import { userAllFavoriteList } from '$lib/entities/logbook/favorite/model/resources.svelte'
  import { saveFavorite } from '$lib/entities/logbook/favorite/write/writes'
  import ShowMoreList from '$lib/entities/membership/user/profile/lists/ShowMoreList.svelte'
  import { m } from '$lib/paraglide/messages'
  import { notifyError } from '$lib/ui/context/toast/toast'
  import { locationCrumb } from '../crumbs'
  import ProfileRouteList from './ProfileRouteList.svelte'
  import SectionHeading from './SectionHeading.svelte'

  // Favorites, grouped by type (public; editing self-only). Loads its own data so the
  // section is self-contained: it renders nothing until the user has favorites.
  interface Props {
    isSelf: boolean
    /** The user’s ascent per route, for the row’s status glyph. */
    status: Map<number, AscentType>
    userId: number
  }

  const { isSelf, status, userId }: Props = $props()

  const favorites = userAllFavoriteList(() => userId)
  // Offline, somebody else's favorites are fragments other queries left, not their list.
  const known = $derived(favorites.phase.kind === 'unavailable' ? [] : favorites.data)
  const favAreaIds = $derived(
    known.filter((favorite) => favorite.entityType === 'area').map((favorite) => favorite.entityId),
  )
  const favBlockIds = $derived(
    known.filter((favorite) => favorite.entityType === 'block').map((favorite) => favorite.entityId),
  )
  const favRouteIds = $derived(
    known.filter((favorite) => favorite.entityType === 'route').map((favorite) => favorite.entityId),
  )
  const favAreas = areaList(() => ({ id: favAreaIds }), { enabled: () => favAreaIds.length > 0 })
  const favBlocks = blockList(() => ({ blockId: favBlockIds }), { enabled: () => favBlockIds.length > 0 })
  const favRoutes = routesByIds(() => favRouteIds)

  // A favorite outlives the thing it points at: the row survives a soft delete while the entity
  // stops resolving. Gate each list on what came BACK, not on how many ids were stored, or a
  // subheading renders over "Nothing here yet." `isEmpty` is ready-and-empty, so this does not
  // hide a list that is still loading.
  const hasRoutes = $derived(favRouteIds.length > 0 && !(favRoutes.phase.kind === 'answered' && favRoutes.phase.empty))
  const hasBlocks = $derived(favBlockIds.length > 0 && !(favBlocks.phase.kind === 'answered' && favBlocks.phase.empty))
  const hasAreas = $derived(favAreaIds.length > 0 && !(favAreas.phase.kind === 'answered' && favAreas.phase.empty))

  // Removing a favorite: the row drops out at once and comes back if the server refuses, which is
  // why the refusal is toasted here rather than left to the window listener.
  const removeFavorite = async (entityType: 'area' | 'block' | 'route', entityId: number): Promise<void> => {
    try {
      await saveFavorite({ entityId, entityType, saved: false, userId })
    } catch (cause) {
      notifyError(cause)
    }
  }
  const removeAllFavorites = async (): Promise<void> => {
    try {
      await Promise.all(
        favorites.data.map((f) =>
          saveFavorite({ entityId: f.entityId, entityType: f.entityType, saved: false, userId }),
        ),
      )
    } catch (cause) {
      notifyError(cause)
    }
  }

  const FAV_LIMIT = 6
</script>

{#snippet subheading(title: string)}
  <h3 class="text-surface-500 text-xs font-semibold">{title}</h3>
{/snippet}

{#snippet removeButton(onClick: () => void)}
  <button
    type="button"
    class="btn-icon btn-icon-sm hover:preset-tonal-surface text-surface-500"
    aria-label={m.favorites_remove()}
    onclick={onClick}
  >
    <Icon name="close" size={18} />
  </button>
{/snippet}

{#snippet blockRow(block: BlockDetail)}
  {#snippet blockRemove()}
    {@render removeButton(() => removeFavorite('block', block.id))}
  {/snippet}

  <BlockRow
    name={block.name}
    action={isSelf ? blockRemove : undefined}
    crumbs={block.areas.map((area) => area.name)}
    topoImagePath={block.topoImages[0]?.path}
    href={resolve('/(app)/(shell)/(explore)/(map)/blocks/[id]', { id: String(block.id) })}
  />
{/snippet}

{#snippet areaRow(area: AreaDetail)}
  {#snippet areaRemove()}
    {@render removeButton(() => removeFavorite('area', area.id))}
  {/snippet}

  <AreaRow
    name={area.name}
    action={isSelf ? areaRemove : undefined}
    crumbs={area.areas.map((ancestor) => ancestor.name)}
    href={resolve('/(app)/(shell)/(explore)/(map)/areas/[id]', { id: String(area.id) })}
  />
{/snippet}

{#snippet removeAllAction()}
  <Dialog destructive title={m.profile_removeAll()} saveText={m.profile_removeAll()} onsave={removeAllFavorites}>
    {#snippet trigger(props)}
      <button {...props} type="button" class={[props.class, 'btn btn-sm preset-tonal-surface']}>
        {m.profile_removeAll()}
      </button>
    {/snippet}
    {#snippet content()}
      {m.profile_removeAllConfirm({ count: favorites.data.length })}
    {/snippet}
  </Dialog>
{/snippet}

{#if hasRoutes || hasBlocks || hasAreas}
  <section class="space-y-3">
    <!-- "Remove all N" names the whole list and removes only what is here, so it waits for all of it. -->
    <SectionHeading
      title={m.profile_favorites()}
      action={isSelf && favorites.phase.kind === 'answered' ? removeAllAction : undefined}
    />

    {#if hasRoutes}
      <div class="space-y-2">
        {@render subheading(m.common_routes())}
        <ProfileRouteList
          resource={favRoutes}
          {status}
          crumbFor={locationCrumb}
          onRemove={isSelf ? (route) => removeFavorite('route', route.id) : undefined}
          emptyText={m.profile_noFavorites()}
        />
      </div>
    {/if}

    <!-- The subheadings sit outside each `QueryState`, so the skeleton already has its heading. -->
    {#if hasBlocks}
      <div class="space-y-2">
        {@render subheading(m.common_blocks())}
        <QueryState resource={favBlocks}>
          {#snippet ready(blocks)}
            <ShowMoreList items={blocks} key={(block) => block.id} limit={FAV_LIMIT} row={blockRow} />
          {/snippet}
        </QueryState>
      </div>
    {/if}

    {#if hasAreas}
      <div class="space-y-2">
        {@render subheading(m.common_areas())}
        <QueryState resource={favAreas}>
          {#snippet ready(areas)}
            <ShowMoreList items={areas} key={(area) => area.id} limit={FAV_LIMIT} row={areaRow} />
          {/snippet}
        </QueryState>
      </div>
    {/if}
  </section>
{/if}
