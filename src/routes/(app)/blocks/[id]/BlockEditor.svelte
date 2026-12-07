<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { areaDetail } from '$lib/entities/area/resources.svelte'
  import BlockForm from '$lib/entities/block/BlockForm.svelte'
  import { blockActionSchema, type BlockDetail, type BlockFormInput } from '$lib/entities/block/dto'
  import { canEditBlock } from '$lib/entities/block/permissions'
  import { blockDetail } from '$lib/entities/block/resources.svelte'
  import { setBlockLocation, updateBlock } from '$lib/entities/block/writes'
  import { entityHref } from '$lib/entities/href'
  import FormGate from '$lib/forms/gate/FormGate.svelte'
  import { noEditPermission } from '$lib/forms/gate/gate'
  import { serverWait } from '$lib/forms/gate/serverWait.svelte'
  import { createFormStore } from '$lib/forms/store.svelte'
  import { conflictBasis, restoreFields, wasOf } from '$lib/forms/was'
  import { m } from '$lib/paraglide/messages'
  import { runCommand } from '$lib/remote/mutation'
  import { dismissRefusal, refusals } from '$lib/state/engine'
  import { getGlobalState } from '$lib/state/global.svelte'
  import { exit } from '$lib/state/navigation.svelte'
  import { notifyError, toaster } from '$lib/state/toast/toast'

  // Shared body for the two block-editor routes: /edit opens on the form, /move jumps
  // straight to the map picker. Both submit `updateBlock`, so the form must carry the
  // current name + location even on /move, or saving after a pin nudge would wipe them.
  interface Props {
    initialStep?: 'form' | 'pin'
    title: string
  }

  const { initialStep = 'form', title }: Props = $props()

  const global = getGlobalState()
  const store = createFormStore(blockActionSchema)
  const block = blockDetail(() => Number(page.params.id))
  // The block's immediate area (last crumb) is the sector the form frames against.
  const area = areaDetail(() => block.data?.areas.at(-1)?.id ?? -1)
  // What the form loaded: a save sends the seeded value of each field it changed (`was`).
  let seeded = { description: '', name: '' }
  const conflicts = conflictBasis()
  // Opened from a refusal notice: the refused edits laid on the device's row, which `was` stays.
  const restoreId = $derived(page.url.searchParams.get('restore'))
  type Pin = { estimated: boolean; lat: number; long: number }
  let restoredPin = $state<null | Pin>()

  /** The refused group in order: an edit carries `name`, a pin move only coordinates. */
  // fallow-ignore-next-line complexity -- one branch per refused write kind, covered by the block edit page test
  function restore(detail: BlockDetail) {
    const refused = refusals().find((refusal) => refusal.id === restoreId)
    const writes = (refused == null ? [] : (refused.writes ?? [refused.args])).map(
      (args) => JSON.parse(args) as Record<string, unknown> & { was?: null | Record<string, unknown> },
    )
    let pin: null | Pin | undefined = writes.length === 0 ? undefined : (detail.geolocation ?? null)
    for (const write of writes) {
      if (!('name' in write))
        pin = { estimated: pin?.estimated ?? false, lat: Number(write.lat), long: Number(write.long) }
      else if ('pin' in (write.was ?? {}))
        pin =
          write.lat == null || write.long == null || write.lat === ''
            ? null
            : { estimated: write.estimated === 'true', lat: Number(write.lat), long: Number(write.long) }
    }
    restoredPin = pin
    const edits = writes.filter((write) => 'name' in write)
    return restoreFields(seeded, edits, ['description', 'name'])
  }

  const submit = async (values: BlockFormInput, pin: object) => {
    const device = block.data?.pending === false && { description: block.data.description, name: block.data.rawName }
    const saved = await updateBlock(values, {
      ...wasOf(conflicts.basis(seeded, device), values, ['description', 'name']),
      ...pin,
    }).catch(conflicts.note)
    if (restoreId != null) void dismissRefusal(restoreId)
    return saved
  }

  const blockHref = $derived(entityHref('blocks', Number(page.params.id)))
  let moving = false

  const wait = serverWait(
    () => block.data,
    'blocks',
    () => page.params.id,
  )
  const denied = $derived(
    block.data == null || canEditBlock(global.userRegions, block.data)
      ? wait.state({ href: blockHref, label: m.blocks_viewBlock() })
      : noEditPermission({ href: blockHref, label: m.blocks_viewBlock() }),
  )
</script>

<svelte:head>
  <title>{title} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- `whole`: BlockForm seeds its pin at mount, and a submit without coordinates removes the pin.
     Open from a notice on this same block changes no row, so nothing else would seed it again. -->
{#key restoreId}
  <FormGate
    action={{ label: initialStep === 'pin' ? m.common_done() : m.common_save() }}
    backLabel={initialStep === 'pin' ? title : undefined}
    cancelTo={blockHref}
    {denied}
    fill={initialStep === 'pin'}
    seed={([block]) => {
      seeded = { description: block.description, name: block.rawName }
      store.fields.set({ ...restore(block), id: String(block.id) })
    }}
    title={initialStep === 'pin' ? m.blocks_add_setLocationTitle() : title}
    waitFor={[
      { notFound: m.blocks_notFound(), resource: block, whole: true },
      { notFound: m.areas_notFound(), resource: area, whole: false },
    ]}
  >
    {#snippet children([detail, area])}
      <!-- `seedKey` and not `{#key}`: BlockForm re-seeds its own pin when the id changes. -->
      <BlockForm
        seedKey={detail.id}
        {area}
        editing
        {store}
        {submit}
        {restoredPin}
        {initialStep}
        initialLocation={detail.geolocation == null
          ? null
          : { lat: detail.geolocation.lat, long: detail.geolocation.long }}
        initialEstimated={detail.geolocation?.estimated ?? false}
        cancelTo={blockHref}
        onLocationCommit={initialStep === 'pin'
          ? // Not `withUndo`, so the failure has to be reported here.
            (coords, was) => {
              // Done stays live while the move waits up to 10 s for its answer: a second tap would refuse as stale.
              if (moving) return
              moving = true
              void setBlockLocation({ id: detail.id, lat: coords.lat, long: coords.long, was })
                .then(async (result) => {
                  if (restoreId != null) void dismissRefusal(restoreId)
                  // Kept on the device: leave and say so, as `Form` does, or Done just sits there.
                  if (result?.queued) {
                    toaster.create({ title: m.form_savedOnDevice(), type: 'info' })
                    await exit(blockHref)
                  } else await runCommand(Promise.resolve(result))
                })
                .catch(notifyError)
                .finally(() => (moving = false))
            }
          : undefined}
        submitLabel={m.common_save()}
        {title}
      />
    {/snippet}
  </FormGate>
{/key}
