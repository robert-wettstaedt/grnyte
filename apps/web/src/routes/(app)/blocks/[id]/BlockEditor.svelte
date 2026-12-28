<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { editSession } from '$lib/components/forms/seed/gate/editSession.svelte'
  import FormGate from '$lib/components/forms/seed/gate/FormGate.svelte'
  import { seedKeyOf } from '$lib/components/forms/seed/gate/gate'
  import { restoreFields, type RefusedWrite } from '$lib/components/forms/seed/was'
  import { rowArg, rowNid, rowRef } from '$lib/entities/device/deviceId.svelte'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import BlockForm from '$lib/entities/guidebook/block/form/BlockForm.svelte'
  import type { BlockDetail, BlockFormInput } from '$lib/entities/guidebook/block/model/dto'
  import { blockDetail } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { setBlockGeolocation, updateBlock } from '$lib/entities/guidebook/block/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { runCommand } from '$lib/infra/remote/access/mutation'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { notifyError, toaster } from '$lib/ui/context/toast/toast'
  import { exit } from '$lib/ui/navigation/navigation.svelte'
  import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
  import { blockActionSchema } from '@grnyte/shared/entities/guidebook/block/schema'
  import { wasOf } from '@grnyte/shared/forms/was'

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
  const block = blockDetail(rowNid('blocks', () => page.params.id))
  // The block's immediate area (last crumb) is the sector the form frames against.
  const area = areaDetail(() => block.data?.areas.at(-1)?.id ?? -1)
  const blockHref = $derived(entityHref('blocks', page.params.id!))
  type Pin = { estimated: boolean; lat: number; long: number }
  const session = editSession<BlockDetail, { description: string; name: string; pin?: null | Pin }>(
    'blocks',
    () => block.data,
    (row) => canEditBlock(global.userRegions, row),
    () => ({ href: blockHref, label: m.blocks_viewBlock() }),
    ({ description, geolocation: at, rawName }) => ({
      description,
      name: rawName,
      pin: at == null ? null : { estimated: at.estimated, lat: at.lat, long: at.long },
    }),
  )
  let restoredPin = $state<null | Pin>()

  /** The refused group in order: an edit carries `name`, a pin move only coordinates. */
  // fallow-ignore-next-line complexity -- one branch per refused write kind, covered by the block edit page test
  function restore(detail: BlockDetail, seeded: { description: string; name: string }, writes: RefusedWrite[]) {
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

  const submit = (values: BlockFormInput, pin: object) =>
    session.save((basis) => updateBlock(values, { ...wasOf(basis, values, ['description', 'name']), ...pin }))

  let moving = false
</script>

<svelte:head>
  <title>{title} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- `whole`: BlockForm seeds its pin at mount, and a submit without coordinates removes the pin.
     Open from a notice on this same block changes no row, so nothing else would seed it again. -->
{#key session.restoreId}
  <FormGate
    action={{ label: initialStep === 'pin' ? m.common_done() : m.common_save() }}
    backLabel={initialStep === 'pin' ? title : undefined}
    cancelTo={blockHref}
    denied={session.denied}
    fill={initialStep === 'pin'}
    seed={([block]) => {
      const seeded = { description: block.description, name: block.rawName }
      store.fields.set({ ...restore(block, seeded, session.seed(seeded)), id: rowRef(block) })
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
        seedKey={seedKeyOf(detail)}
        {area}
        conflicts={session.conflicts}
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
              void setBlockGeolocation({ id: rowArg(detail), lat: coords.lat, long: coords.long, was })
                .then(async (result) => {
                  session.dismiss()
                  // Kept on the device: leave and say so, as `Form` does, or Done just sits there.
                  if (result?.queued) {
                    toaster.create({ title: m.form_savedOnDevice(), type: 'info' })
                    await exit(blockHref)
                  } else await runCommand(Promise.resolve(result))
                })
                // A conflict is told, and kept so the next Done moves the pin from the one it was refused over.
                .catch((cause) => {
                  try {
                    session.conflicts.note(cause)
                  } catch {
                    notifyError(cause)
                  }
                })
                .finally(() => (moving = false))
            }
          : undefined}
        submitLabel={m.common_save()}
        {title}
      />
    {/snippet}
  </FormGate>
{/key}
