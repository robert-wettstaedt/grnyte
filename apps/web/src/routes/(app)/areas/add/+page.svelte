<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import ErrorState from '$lib/components/feedback/states/ErrorState.svelte'
  import { refusalsWait, reopenCreate, type Reopened } from '$lib/components/feedback/WriteOutcomes/kept'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { randomId } from '$lib/components/forms/core/randomId'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { seedOnKeyChange } from '$lib/components/forms/seed/seed.svelte'
  import { type AreaFormInput } from '$lib/entities/guidebook/area/model/dto'
  import AreaFormFields from '$lib/entities/guidebook/area/write/AreaFormFields.svelte'
  import { createArea } from '$lib/entities/guidebook/area/write/writes'
  import BelongsTo from '$lib/entities/guidebook/merge/picker/BelongsTo.svelte'
  import { regionDisplayName } from '$lib/entities/membership/region/model/mapper'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { replaceUrl } from '$lib/ui/navigation/navigation.svelte'
  import { canAddArea } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { createAreaSchema } from '@grnyte/shared/entities/guidebook/area/schema'

  // The top-level counterpart of `/areas/[id]/add`: an area with no parent, which is what a fresh
  // region needs before anything else can exist, and what a region covering two separate forests
  // needs a second of. Same form, same mutation - `AreaFormFields` renders its region select when
  // `parentFk` is absent and there is more than one region to pick from.
  const global = getGlobalState()
  // Per mount and top-level: no `parentFk` from another screen can nest this area.
  const store = createFormStore(createAreaSchema)
  // Opened from its refusal notice, the refused area under its own uuid, read in the seed.
  const restoreId = page.url.searchParams.get('restore')
  let reopened = $state<Reopened<AreaFormInput>>()
  // One per form: saving again after a refusal, or the queue sending late, makes one area.
  let uuid = randomId()
  const seed = () => {
    reopened = reopenCreate(store, restoreId)
    uuid = reopened?.args.uuid ?? uuid
    return { ...reopened?.args, parentFk: '', regionFk: preselected == null ? '' : String(preselected) }
  }
  // Refused for its parent: it stays empty until a place is picked; an area picked reopens it there.
  let placed = $state<string>()
  const place = ({ id, name }: { id: null | number; name: string }) => {
    if (id == null) placed = name
    else void replaceUrl(`${entityHref('areas', id)}/add?restore=${page.url.searchParams.get('restore')}`)
  }

  const regions = $derived(
    global.userRegions.filter((region) => canAddArea(global.userRegions, { regionFk: region.regionFk, type: 'area' })),
  )

  // Prefilled from the link that sent them here (the empty-region state carries one), or from the
  // single region they belong to. Only somebody in several regions is asked to pick.
  // Derived, not read once: this is one route, so a value read at init keeps preselecting the
  // region the reader arrived from.
  const requested = $derived(page.url.searchParams.get('regionFk'))
  const preselected = $derived.by(() => {
    const asked = regions.find((region) => String(region.regionFk) === requested)
    if (asked != null) return asked.regionFk
    // A link named a region not in the list yet: memberships arrive row by row, so falling
    // through to "the only one I can see" creates the area somewhere the URL never named.
    if (requested != null) return undefined
    return regions.length === 1 ? regions[0].regionFk : undefined
  })

  // `''` rather than `undefined` when nothing is preselected: it has to match the prompt option's
  // value, or the select binds to nothing and renders as an empty box with no hint at all.
  //
  // Keyed rather than a bare effect: `regions` re-derives whenever memberships resync.
  // Field-level, not a root `fields.set`, which replaces the whole input and would wipe a name
  // being typed. Not free: memberships blinking down to one and back still rewrite the select.
  seedOnKeyChange(
    () => preselected ?? '',
    () => store.fields.regionFk.set(preselected == null ? '' : String(preselected)),
  )

  // Names the region, not the level: "top-level" describes the data, not a place. The fallback is
  // the cold arrival, with no region to name.
  const title = $derived.by(() => {
    const region = regions.find((candidate) => candidate.regionFk === preselected)
    return region == null ? m.areas_newArea() : m.areas_newAreaIn({ name: regionDisplayName(region) })
  })
</script>

<svelte:head>
  <title>{title} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#if regions.length === 0}
  <!-- A permission state, not a 404: nobody looked up an area. Reachable by URL, and by the
       explore empty state's CTA if the region's roles change between render and click. -->
  <ErrorState type="generic" title={m.form_noPermissionTitle()} description={m.areas_noAddableRegion()} />
{:else}
  <Form
    cancelTo={resolve('/explore')}
    {store}
    submit={async (values) => {
      const created = await createArea({ ...values, uuid })
      await reopened?.requeue()
      return created
    }}
    {seed}
    submitDisabled={reopened?.parentIssue != null && placed == null}
    submitLabel={m.common_add()}
    {title}
    waitFor={[refusalsWait(restoreId)]}
  >
    {#if reopened?.parentIssue != null && preselected != null}
      <BelongsTo
        issue={placed == null ? reopened.parentIssue : undefined}
        kind="areas"
        name={String(reopened.args.name ?? '')}
        onpicked={place}
        picked={placed}
        regionFk={preselected}
      />
    {/if}
    <AreaFormFields form={store} />
  </Form>
{/if}
