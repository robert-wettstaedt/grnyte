<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { editSession } from '$lib/components/forms/seed/gate/editSession.svelte'
  import { rowNid } from '$lib/entities/device/deviceId.svelte'
  import { blockDetail } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { routeDetail } from '$lib/entities/guidebook/route/model/resources.svelte'
  import AscentFormFields from '$lib/entities/logbook/ascent/form/AscentFormFields.svelte'
  import { ascentEditSeed, ascentEditWas, ascentRestore } from '$lib/entities/logbook/ascent/form/editSeed'
  import { type AscentDetail, type AscentFormInput } from '$lib/entities/logbook/ascent/model/dto'
  import { ascentDetail } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import { updateAscent } from '$lib/entities/logbook/ascent/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canEditAscent } from '@grnyte/shared/entities/logbook/ascent/permissions'
  import { ascentActionSchema } from '@grnyte/shared/entities/logbook/ascent/schema'

  const global = getGlobalState()
  const store = createFormStore(ascentActionSchema)
  const ascent = ascentDetail(rowNid('ascents', () => page.params.id))
  // The route and its block frame the form (context card, breadcrumb, mentions region).
  const route = routeDetail(() => ascent.data?.routeFk ?? -1)
  const block = blockDetail(() => route.data?.blockFk ?? -1)

  // The ascent's own URL until it loads: it forwards to the route once it knows which.
  const routeHref = $derived(
    ascent.data == null ? entityHref('ascents', page.params.id!) : entityHref('routes', ascent.data.routeFk),
  )

  const session = editSession<AscentDetail, ReturnType<typeof ascentEditSeed>>(
    'ascents',
    () => ascent.data,
    (row) => canEditAscent(global.userRegions, global.user?.id, row),
    () => ({ href: routeHref, label: m.routes_viewRoute() }),
    ascentEditSeed,
    m.ascents_notYours,
  )

  // Opened from a refusal notice: the refused edits laid on the device's ascent.
  const seed = (ascent: AscentDetail) => {
    const seeded = ascentEditSeed(ascent)
    return ascentRestore(seeded, session.seed(seeded))
  }

  const submit = (values: AscentFormInput) =>
    session.save((basis) => updateAscent(values, ascentEditWas(basis, values)))
</script>

<svelte:head>
  <title>{m.ascents_editAscent()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- Each row keys off the one before it, so they wait in order behind one skeleton. -->
<!-- Open from a notice on this same ascent changes no row, so nothing else would seed it again. -->
{#key session.restoreId}
  <Form
    cancelTo={routeHref}
    denied={session.denied}
    {store}
    {submit}
    seed={([ascent]) => seed(ascent)}
    submitLabel={m.common_save()}
    title={m.ascents_editAscent()}
    waitFor={[
      { notFound: m.ascents_notFound(), resource: ascent, whole: false },
      { frames: true, notFound: m.routes_notFound(), resource: route, whole: false },
      { frames: true, notFound: m.blocks_notFound(), resource: block, whole: false },
    ]}
  >
    {#snippet fields([ascent, route, block])}
      <AscentFormFields {ascent} {block} conflicts={session.conflicts} form={store} {route} />
    {/snippet}
  </Form>
{/key}
