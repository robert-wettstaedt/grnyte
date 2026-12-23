<script lang="ts">
  import { page } from '$app/state'
  import ErrorState from '$lib/components/feedback/states/ErrorState.svelte'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import type { MoveKind } from '$lib/entities/guidebook/merge/move/moves'
  import BelongsTo from '$lib/entities/guidebook/merge/picker/BelongsTo.svelte'
  import { m } from '$lib/paraglide/messages'
  import { refusals, refusalsAnswered } from '$lib/ui/connectivity/engine'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { back, replaceUrl } from '$lib/ui/navigation/navigation.svelte'
  import { checkRegionPermission, REGION_PERMISSION_EDIT } from '@grnyte/shared/entities/membership/region/permissions'

  // A create refused for its parent, opened from its notice (`?restore`): once a place is picked, its add form there
  // reopens it with what was typed.
  interface Props {
    /** The add form under the place picked. */
    formOf: (parent: number) => string
    kind: MoveKind
    title: string
  }

  const { formOf, kind, title }: Props = $props()

  const global = getGlobalState()
  const restoreId = page.url.searchParams.get('restore')
  const kept = $derived(refusals().find(({ dependents, id }) => id === restoreId && dependents != null))
  const name = $derived(kept == null ? '' : String((JSON.parse(kept.args) as { name?: string }).name ?? ''))
  const editable = $derived(
    global.userRegions.filter((region) =>
      checkRegionPermission(global.userRegions, [REGION_PERMISSION_EDIT], region.regionFk),
    ),
  )
  // shortcut: with its parent gone from the device too, the first region it may add to; a region select once
  // someone edits in several.
  const regionFk = $derived(Number(page.url.searchParams.get('regionFk') ?? editable[0]?.regionFk))

  const pick = ({ id }: { id: null | number }) => {
    if (id == null) return
    const rest = [...page.url.searchParams].filter(([key]) => key !== 'regionFk')
    void replaceUrl(`${formOf(id)}?${new URLSearchParams(rest)}`)
  }
</script>

<PageHeader backLabel={m.common_cancel()} onback={() => back('/explore')} {title} />

<div class="mx-auto flex w-full max-w-screen-sm flex-col gap-7 px-4 py-6">
  {#if kept != null && Number.isFinite(regionFk)}
    <BelongsTo issue={kept.message ?? undefined} {kind} {name} onpicked={pick} {regionFk} />
  {:else if refusalsAnswered()}
    <!-- Reached only from a refusal notice: a saved, discarded or unknown one has nothing to reopen. -->
    <ErrorState type="notfound" />
  {/if}
</div>
