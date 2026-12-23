<!-- One layer's form, for its page and for adding one. It sends that layer only, with `was` the stored layer it
     loaded, so other layers are never written back. -->
<script lang="ts">
  import { resolve } from '$app/paths'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import ConflictFrame from '$lib/components/forms/fields/conflict/ConflictFrame.svelte'
  import ConflictStrip from '$lib/components/forms/fields/conflict/ConflictStrip.svelte'
  import { createConflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import EditKeys from '$lib/components/forms/seed/EditKeys.svelte'
  import { seedFollowingRows } from '$lib/components/forms/seed/seed.svelte'
  import { formError } from '$lib/components/forms/validation/schemas'
  import type * as z from '$lib/components/forms/validation/zod'
  import Dialog from '$lib/components/overlay/Dialog.svelte'
  import { blockMapList } from '$lib/entities/guidebook/block/model/resources.svelte'
  import { regionAdminScreen } from '$lib/entities/membership/region/admin/adminScreen.svelte'
  import { regionMapLayerFormSchema } from '$lib/entities/membership/region/model/dto'
  import { readCoverage } from '$lib/entities/membership/region/settings/coverage'
  import {
    layerUrl,
    mapLayerSchema,
    mapLayerSegment,
    mapLayersText,
    toLayerForm,
  } from '$lib/entities/membership/region/settings/settings'
  import { updateRegionMapLayers } from '$lib/entities/membership/region/write/writes'
  import { m } from '$lib/paraglide/messages'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { notifyError } from '$lib/ui/context/toast/toast'
  import { exit } from '$lib/ui/navigation/navigation.svelte'
  import { mapLayerKey, type LonLatBounds, type MapLayer } from '@grnyte/shared/map/layers/stored'
  import { untrack } from 'svelte'
  import { slide } from 'svelte/transition'
  import LayerFields from './LayerFields.svelte'
  import LayerPreview from './LayerPreview.svelte'
  import MapLayersGate from './MapLayersGate.svelte'

  interface Props {
    segment?: string
  }

  const { segment }: Props = $props()

  const BLANK = { attributions: '', bounds: '', maxZoom: '', minZoom: '', name: '', opacity: '', url: '' }
  const DEBOUNCE_MS = 500

  const screen = regionAdminScreen()
  const store = createFormStore(regionMapLayerFormSchema)
  const fields = store.fields
  const stored = $derived(screen.membership?.settings.mapLayers ?? [])
  const listHref = $derived(resolve('/(app)/regions/[regionId]/map-layers', { regionId: String(screen.regionId) }))

  /** The rows as seeded, and which one this page edits: mapped once per seed, never from form
   *  values (typing the address would lose it) nor the live list (it moves on under an edit). */
  let seeded = $state<MapLayer[]>([])
  let shown = $state<number>()
  let confirming = $state(false)
  let capOpen = $state(false)

  const row = $derived(shown == null || shown < 0 ? undefined : fields.layer)
  /** The stored layer this form loaded, null on the add page. */
  const loaded = $derived(shown == null ? null : (seeded[shown] ?? null))

  /** The address of the last refused save: Theirs may sit there when another admin moved the layer to it too. */
  let refusedKey = $state<string>()
  // fallow-ignore-next-line complexity -- the two places Theirs can be, verified by driving
  const theirs = (): MapLayer | null =>
    stored.find((layer) => loaded != null && mapLayerKey(layer) === mapLayerKey(loaded)) ??
    stored.find((layer) => mapLayerKey(layer) === refusedKey) ??
    null
  // One whole-layer conflict. Theirs null reads "Removed or address changed".
  const conflicts = createConflicts(() => screen.membership?.synced === true && { layer: theirs() })
  const layerAccess = {
    set: (value: unknown) => {
      // A stored layer from Theirs, or the held form values back for Mine; a removed Theirs leaves the fields.
      if (value == null) return
      fields.layer.set('type' in (value as object) ? toLayerForm(value as MapLayer) : (value as never))
    },
    value: () => $state.snapshot(fields.layer.value()),
  }
  const conflict = $derived(conflicts.view('layer', layerAccess))
  const theirsGone = $derived(conflict?.side === 'theirs' && theirs() == null)
  /** What a save sends as `was`: the loaded layer, or past a conflict the stored one (null re-adds it). */
  const wasNow = () => conflicts.basis({ layer: loaded }).layer

  seedFollowingRows(
    // fallow-ignore-next-line complexity -- the seed gate, verified by driving (13.3)
    () =>
      screen.membership?.synced === true && screen.membership.layersComplete
        ? `${screen.regionId}:${segment ?? 'add'}`
        : undefined,
    () => mapLayersText(stored),
    () => fields.value(),
    // fallow-ignore-next-line complexity -- the seed, verified by driving (13.3)
    () => {
      seeded = [...stored]
      shown = segment == null ? stored.length : stored.findIndex((layer) => mapLayerSegment(layer) === segment)
      fields.set({
        id: String(screen.regionId),
        layer: segment == null || shown < 0 ? BLANK : toLayerForm(stored[shown]),
      })
      capOpen = shown >= 0 && stored[shown]?.maxZoom != null
      startRead()
    },
  )

  // Coverage read from the service. Kept here, never in the form, so a read on open does not count
  // as an edit (which would stop the seed following newer rows after a reload).
  let readResult = $state<LonLatBounds | null>()
  let reading: AbortController | undefined
  let timer: ReturnType<typeof setTimeout> | undefined
  /** One promise per answer awaited, from the first keystroke to the read that answers it: Save
   *  may already be waiting on it, so a later step must settle this one, never replace it. */
  let pending: undefined | { done: () => void; promise: Promise<void> }

  const awaitAnswer = () => {
    if (pending == null) {
      let done = () => {}
      const promise = new Promise<void>((resolve) => (done = resolve))
      pending = { done, promise }
    }
  }

  const answer = (result: LonLatBounds | null) => {
    readResult = result
    pending?.done()
    pending = undefined
  }

  const addressLayer = (text = String(row?.url.value() ?? '')): MapLayer | null => {
    const parsed = layerUrl.safeParse(text)
    return parsed.success ? { attributions: null, minZoom: null, name: '', opacity: null, ...parsed.data } : null
  }

  function startRead() {
    reading?.abort()
    clearTimeout(timer)
    readResult = undefined
    awaitAnswer()
    const target = addressLayer()

    if (target == null) {
      answer(null)
      return
    }

    const controller = new AbortController()
    reading = controller
    void readCoverage(target, fetch, controller.signal).then((result) => {
      if (!controller.signal.aborted) answer(result)
    })
  }

  /** Given the field's own value: this runs before the form's bubbling `capture` stores it. */
  function onAddressInput(event: Event) {
    row?.bounds.set('')
    reading?.abort()
    clearTimeout(timer)
    // An address that does not parse asks no service, so it shows no reading state either.
    if (addressLayer((event.currentTarget as HTMLTextAreaElement).value) == null) {
      answer(null)
      return
    }
    readResult = undefined
    // Pending from the first keystroke, so a quick Save waits for this address's answer.
    awaitAnswer()
    timer = setTimeout(startRead, DEBOUNCE_MS)
  }

  // Leaving mid-debounce must not still ask the service.
  $effect(() => () => {
    clearTimeout(timer)
    reading?.abort()
  })

  /** Other stored layers the form would refuse: named with a link, though this save leaves them as they are. */
  const hiddenInvalid = $derived(
    seeded.filter((layer, index) => index !== shown && !mapLayerSchema.safeParse(toLayerForm(layer)).success),
  )

  const hasAddress = $derived(addressLayer() != null)

  const duplicate = $derived.by(() => {
    const own = addressLayer()
    if (own == null) return false
    const key = mapLayerKey(own)
    return seeded.some((layer, index) => index !== shown && mapLayerKey(layer) === key)
  })

  let waiting = $state(false)

  // fallow-ignore-next-line complexity -- page logic, verified by driving (13.3); pages have no component tests by agreement
  const beforeSubmit = async () => {
    if (shown == null) return false
    if (duplicate) {
      store.setIssue('layer.url', formError('regions_mapLayerDuplicate'))
      return false
    }
    waiting = true
    try {
      await pending?.promise
    } finally {
      waiting = false
    }
    // Never `null` over a coverage the admin typed.
    if (readResult != null) row?.bounds.set(readResult.join(','))
    return true
  }

  const submit = async (values: z.input<typeof regionMapLayerFormSchema>) => {
    // Keeping a gone Theirs sends nothing, and the form leaves.
    if (theirsGone) return
    const address = addressLayer()
    refusedKey = address == null ? undefined : mapLayerKey(address)
    return updateRegionMapLayers({ ...values, was: wasNow() }).catch(conflicts.note)
  }

  let removing = $state(false)
  const remove = async () => {
    if (loaded == null) return
    removing = true
    try {
      await updateRegionMapLayers({ id: String(screen.regionId), layer: null, was: wasNow() }).catch(conflicts.note)
      await exit(listHref)
    } catch (cause) {
      // A conflict shows on the layer; anything else says so.
      if (conflict == null) notifyError(cause)
    } finally {
      removing = false
    }
  }

  // At every zoom: framed on a whole state it sits far below a typical "show from zoom".
  let previewLayer = $state<MapLayer>()
  $effect(() => {
    // A deep snapshot, so the effect tracks every field and not only the row object.
    const value = $state.snapshot(row?.value())
    const coverage = readResult
    const update = () => {
      const parsed = mapLayerSchema.safeParse(value)
      if (!parsed.success) return
      previewLayer = { ...parsed.data, ...(coverage == null ? {} : { bounds: coverage }), minZoom: null }
    }
    // The first value at once, so the preview does not open framed on something else.
    if (untrack(() => previewLayer) == null) update()
    const handle = setTimeout(update, DEBOUNCE_MS)
    return () => clearTimeout(handle)
  })

  const blocks = blockMapList()
  const regionBlocks = $derived(
    blocks.data.flatMap((block) =>
      block.regionFk === screen.regionId && block.geolocation != null
        ? [[block.geolocation.lat, block.geolocation.long] as [number, number]]
        : [],
    ),
  )

  const title = $derived(
    segment == null ? m.regions_mapLayerAdd() : (seeded[shown ?? -1]?.name ?? m.regions_mapLayers()),
  )
</script>

<svelte:head>
  <title>{title} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<MapLayersGate backTo={listHref} notFound={shown != null && shown < 0} ready={shown != null}>
  <Form
    {store}
    cancelTo={listHref}
    fill
    onBeforeSubmit={beforeSubmit}
    {submit}
    submitDisabled={waiting || removing}
    submitLabel={m.common_save()}
    {title}
  >
    <div class="mx-auto grid w-full max-w-5xl gap-6 px-4 py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-10">
      <EditKeys id={fields.id} />

      <div class="md:order-2">
        <div class="md:sticky md:top-4">
          <LayerPreview blocks={regionBlocks} layer={previewLayer} />
        </div>
      </div>

      {#if row != null}
        <div class="flex min-w-0 flex-col gap-5 md:order-1">
          <ConflictStrip {conflicts} />
          <ConflictFrame class="flex flex-col gap-5" {conflict}>
            {#snippet header()}
              <!-- Always laid out, so picking a side never moves the switch. -->
              <p
                class="text-surface-700-300 text-sm font-semibold"
                class:invisible={!theirsGone}
                aria-hidden={!theirsGone}
              >
                {m.regions_mapLayerTheirsGone()}
              </p>
            {/snippet}
            <!-- A gone Theirs has nothing to edit; Mine's values stay held in the store. -->
            {#if !theirsGone}
              <div class="flex flex-col gap-5" transition:slide={{ duration: motion(150) }}>
                <LayerFields
                  bind:capOpen
                  {hasAddress}
                  {hiddenInvalid}
                  {onAddressInput}
                  read={readResult}
                  regionId={screen.regionId}
                  {row}
                />
              </div>
            {/if}
          </ConflictFrame>

          {#if segment != null && !theirsGone}
            <!-- A gone Theirs has nothing left to remove. -->
            <button
              class="btn preset-tonal-error w-full sm:w-auto sm:self-start"
              disabled={waiting || removing}
              onclick={() => (confirming = true)}
              type="button"
              transition:slide={{ duration: motion(150) }}
            >
              <Icon name="trash" size={16} />
              {m.regions_mapLayerRemove()}
            </button>
          {/if}
        </div>
      {/if}
    </div>
  </Form>

  <!-- Mounted only while asked: Dialog portals its content on mount (TagRow guards the same way). -->
  {#if confirming}
    <Dialog
      destructive
      onOpenChange={() => (confirming = false)}
      onsave={remove}
      open
      saveText={m.common_remove()}
      title={m.regions_mapLayerRemove()}
    >
      {#snippet content()}
        {m.regions_mapLayerRemoveConfirm({ name: seeded[shown ?? -1]?.name ?? '' })}
      {/snippet}
    </Dialog>
  {/if}
</MapLayersGate>
