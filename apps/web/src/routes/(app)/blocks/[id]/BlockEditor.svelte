<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { editSession } from '$lib/components/forms/seed/gate/editSession.svelte'
  import FormGate from '$lib/components/forms/seed/gate/FormGate.svelte'
  import { rowArg, rowNid, rowRef } from '$lib/entities/device/deviceId.svelte'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import BlockForm from '$lib/entities/guidebook/block/form/BlockForm.svelte'
  import { blockEditSeed, withPins, type Pin } from '$lib/entities/guidebook/block/form/editSeed'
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
  import { restoreFields, wasOf } from '@grnyte/shared/forms/was'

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
  const session = editSession<BlockDetail, ReturnType<typeof blockEditSeed>>(
    'blocks',
    () => block.data,
    (row) => canEditBlock(global.userRegions, row),
    () => ({ href: blockHref, label: m.blocks_viewBlock() }),
    blockEditSeed,
  )
  let restoredPin = $state<null | Pin>()
  /** The pin a save replaces. Raw: it goes out as mutator args. */
  let seededPin = $state.raw<null | Pin>(null)

  function seed(block: BlockDetail) {
    const device = blockEditSeed(block)
    const fields = ['description', 'name', 'pin'] as const
    const writes = session.seed(device, { read: (stored) => withPins(stored, device.pin) })
    const { pin, ...values } = restoreFields(device, writes, fields)
    restoredPin = writes.length === 0 ? undefined : pin
    seededPin = session.seeded.pin
    store.fields.set({ ...values, id: rowRef(block) })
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
    seed={([block]) => seed(block)}
    title={initialStep === 'pin' ? m.blocks_add_setLocationTitle() : title}
    waitFor={[
      { notFound: m.blocks_notFound(), resource: block, whole: true },
      { frames: true, notFound: m.areas_notFound(), resource: area, whole: false },
    ]}
  >
    {#snippet children([detail, area], seedKey)}
      <!-- `seedKey` and not `{#key}`: BlockForm re-seeds its own pin when the id changes. The gate's, which changes only
           once `seed` has set the pins. -->
      <BlockForm
        {seedKey}
        {area}
        conflicts={session.conflicts}
        editing
        {store}
        {submit}
        {restoredPin}
        {initialStep}
        initialLocation={seededPin}
        initialEstimated={seededPin?.estimated ?? false}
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
