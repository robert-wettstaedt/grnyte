<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import ReauthStep, { withReauth } from '$lib/auth/reauth/ReauthStep.svelte'
  import QueryError from '$lib/components/feedback/QueryState/QueryError.svelte'
  import { remoteResource } from '$lib/components/feedback/QueryState/remoteResource'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import AuthField from '$lib/components/forms/fields/AuthField.svelte'
  import { submitCommand } from '$lib/components/forms/submit/command'
  import type * as z from '$lib/components/forms/validation/zod'
  import { ownerOnlyDenied } from '$lib/entities/membership/region/admin/adminScreen.svelte'
  import { deleteRegionSchema } from '$lib/entities/membership/region/model/dto'
  import { regionDetail } from '$lib/entities/membership/region/model/resources.svelte'
  import { deleteRegionCommand, regionDeletionPreview } from '$lib/entities/membership/region/write/regions.remote'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { holdWhileDeleting, whileDeleting } from '$lib/sync/resource/deleting.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { toaster } from '$lib/ui/context/toast/toast'
  import { slide } from 'svelte/transition'

  const global = getGlobalState()
  const regionId = $derived(Number(page.params.regionId))
  const region = regionDetail(() => regionId)
  const store = createFormStore(deleteRegionSchema)

  const regionHref = $derived(entityHref('regions', regionId))
  const isOwner = $derived(region.data?.owner.id === global.user?.id)
  const preview = $derived(isOwner ? remoteResource(regionDeletionPreview({ regionFk: regionId })) : undefined)
  const counts = $derived(preview?.data)

  const denied = $derived(ownerOnlyDenied(region.data, global.user?.id))

  const shown = holdWhileDeleting(region, 'regions', () => regionId)

  // No `password`: a present key marks a tab from before re-authentication.
  const seed = () => ({ name: '', regionFk: regionId })
  let confirmed = $state(false)
  let step: ReauthStep | undefined = $state()

  // The region is gone, so the form leaves for settings rather than its own `cancelTo`.
  const submit = (values: z.input<typeof deleteRegionSchema>) =>
    whileDeleting('regions', regionId, async () => {
      await withReauth(step, () => submitCommand(() => deleteRegionCommand(values)))
      return { redirectTo: resolve('/settings') }
    })
  const onSubmitted = () => {
    toaster.create({ title: m.regions_deleted({ name: shown.data?.name ?? '' }), type: 'info' })
  }
</script>

<svelte:head>
  <title>{m.regions_delete()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<Form
  cancelTo={regionHref}
  {denied}
  destructive
  {onSubmitted}
  {seed}
  {store}
  {submit}
  submitDisabled={preview?.phase.kind !== 'answered' || !confirmed}
  submitLabel={m.common_delete()}
  title={m.regions_delete()}
  waitFor={[{ notFound: m.regions_notFound(), resource: shown, whole: false }]}
>
  {#snippet fields([detail])}
    <p class="text-surface-600-400 text-[14.5px] leading-normal">{m.regions_deleteIntro({ region: detail.name })}</p>

    {#key regionId}
      <ReauthStep
        bind:this={step}
        bind:confirmed
        action="region.delete"
        email={page.data.session?.user.email ?? ''}
        target={String(regionId)}
        ready={preview?.phase.kind === 'answered' || preview?.phase.kind === 'error'}
      />
    {/key}

    <!-- Intro, step, preview, then the name: a late preview and the revealed field both land below. -->
    {#if preview?.phase.kind === 'error'}
      <QueryError />
    {/if}
    {#if counts != null && counts.members > 0}
      <div
        class="card preset-tonal-warning space-y-1 p-4 text-sm"
        role="status"
        transition:slide={{ duration: motion(150) }}
      >
        <p>{m.regions_deleteMembers({ count: counts.members })}</p>
        {#if counts.ascents > 0}
          <p>{m.regions_deleteAscents({ count: counts.ascents })}</p>
        {/if}
      </div>
    {/if}

    {#if confirmed}
      <div transition:slide={{ duration: motion(150) }}>
        <AuthField
          field={store.fields.name}
          label={m.regions_deleteNameLabel({ region: detail.name })}
          type="text"
          autocomplete="off"
          enterkeyhint="go"
          autofocus
        />
      </div>
    {/if}
  {/snippet}
</Form>
