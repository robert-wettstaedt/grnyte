<script lang="ts">
  import Form from '$lib/components/forms/core/Form.svelte'
  import type { FormStore } from '$lib/components/forms/core/store.svelte'
  import type { Conflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import { seedOnKeyChange } from '$lib/components/forms/seed/seed.svelte'
  import { rowRef } from '$lib/entities/device/deviceId.svelte'
  import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
  import type { MutationResult } from '$lib/infra/remote/access/mutation'
  import { createAreaPickerMapData } from '$lib/map/explore/exploreData.svelte'
  import { userLocation } from '$lib/map/locate/userLocation.svelte'
  import GeolocationPickerScreen from '$lib/map/picker/GeolocationPickerScreen.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { toaster } from '$lib/ui/context/toast/toast'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import BlockGeolocationConfirm from '../geolocation/BlockGeolocationConfirm.svelte'
  import type { BlockFormInput } from '../model/dto'
  import BlockFormFields from './BlockFormFields.svelte'

  type Coords = { lat: number; long: number }
  type Pin = { estimated: boolean; lat: number; long: number }

  const pinOf = (location: Coords | null, isEstimated: boolean): null | Pin =>
    location == null ? null : { estimated: isEstimated, lat: location.lat, long: location.long }

  // The combined add/edit-block form: switches between the field form and a full-screen picker
  // sub-editor, and gates submit with a confirm when no location is set. Edit reuses this verbatim,
  // passing `updateBlock`, an `initialLocation`, and an "Edit block"/"Save" title and label.
  interface Props {
    /** The sector the block belongs to: drives the breadcrumb and the picker's framing. */
    area: AreaDetail
    /** Where cancelling goes when nothing of the app is behind this screen. Forwarded to `Form`,
     *  and used by the picker's own back control. */
    cancelTo: string
    /** On an edit form: the fields someone else changed meanwhile. */
    conflicts?: Conflicts
    /** Editing an existing block: switches the no-location confirm to "Save …" wording. */
    editing?: boolean
    /** Pre-fill the "rough guess" toggle from the block's existing pin when editing. */
    initialEstimated?: boolean
    /** Pre-fill the location, e.g. the block's existing pin when editing. */
    initialLocation?: Coords | null
    /** Open straight on the map picker (the "Move on the map" shortcut) instead of the form. */
    initialStep?: 'form' | 'pin'
    /** Move mode: the picker's "Done" commits the pin through this callback instead of returning to the form.
     *  `was` is the pin the save replaces. */
    onLocationCommit?: (coords: Coords, was: Coords | null) => void
    /** A refused edit's pin, shown in place of `initialLocation`, which stays the pin a save replaces. */
    restoredPin?: null | Pin
    /** The entity this form is about: the area when adding, the block when editing. Required,
     *  because an absent key never seeds and the previous entity's values would survive. */
    seedKey: number | string
    /** The fields; the pin and its rough-guess flag are written into it from here. */
    store: FormStore<BlockFormInput, unknown>
    /** The write, given the validated values and, when the pin changed, the pin the form loaded. */
    submit: (values: BlockFormInput, was: { pin?: null | Pin }) => Promise<MutationResult<unknown>>
    submitLabel: string
    title: string
  }

  const {
    area,
    cancelTo,
    conflicts,
    editing = false,
    initialEstimated = false,
    initialLocation = null,
    initialStep = 'form',
    onLocationCommit,
    restoredPin,
    seedKey,
    store,
    submit,
    submitLabel,
    title,
  }: Props = $props()

  const global = getGlobalState()

  // The same blocks/areas/parking the /explore map renders (for the picker + located preview),
  // framed on the area's existing blocks.
  const picker = createAreaPickerMapData(
    () => area.id,
    () => global.user?.id,
  )

  function shownLocation(): Coords | null {
    if (restoredPin === undefined) return initialLocation
    return restoredPin && { lat: restoredPin.lat, long: restoredPin.long }
  }

  // Re-seeded here rather than by a `{#key}` from outside, which would rebuild the form and its map.
  // svelte-ignore state_referenced_locally
  let step = $state<'form' | 'pin'>(initialStep)
  let committed = $state<Coords | null>(shownLocation())
  // svelte-ignore state_referenced_locally
  let estimated = $state(restoredPin?.estimated ?? initialEstimated)
  /** The pin this form loaded, which a pin edit replaces. Not `$derived`: `initialLocation` is live.
   *  Raw: it goes out as mutator args, which Zero freezes. */
  // svelte-ignore state_referenced_locally
  let seededPin = $state.raw(pinOf(initialLocation, initialEstimated))

  seedOnKeyChange(
    () => seedKey,
    () => {
      step = initialStep
      committed = shownLocation()
      estimated = restoredPin?.estimated ?? initialEstimated
      seededPin = pinOf(initialLocation, initialEstimated)
      // Answer the held submit: an unsettled promise leaves `pending` up and Save disabled.
      closeConfirm(false)
      locating = false
    },
  )
  // The pin lives in this component's state; the store sends what it holds, so it is written in.
  $effect(() => {
    store.fields.areaId.set(rowRef(area))
    store.fields.lat.set(committed == null ? '' : String(committed.lat))
    store.fields.long.set(committed == null ? '' : String(committed.long))
    store.fields.estimated.set(committed != null && estimated ? 'true' : '')
  })

  let confirmOpen = $state(false)
  // Resolves the held submit (see beforeSubmit) once the user answers the confirm dialog.
  let confirmResolve: ((saveAnyway: boolean) => void) | undefined

  // One-shot device location via the shared watcher: enable on tap, commit the first
  // fix, then disable. The "Located" card is the confirmation, so only a failure toasts.
  let locating = $state(false)
  const location = userLocation(() => locating)
  $effect(() => {
    if (!locating) return
    const current = location.current
    if (current === undefined) return // still waiting for the first fix
    locating = false
    if (current === null) {
      toaster.create({ title: m.blocks_add_locateError(), type: 'error' })
    } else {
      committed = { lat: current.lat, long: current.long }
    }
  })

  // Gate the submit: a located block saves immediately; an unlocated one holds the submit
  // open while the confirm dialog asks, resolving true (save anyway) or false (cancel).
  const beforeSubmit = () =>
    committed != null
      ? true
      : new Promise<boolean>((resolve) => {
          confirmResolve = resolve
          confirmOpen = true
        })

  const closeConfirm = (saveAnyway: boolean) => {
    confirmOpen = false
    confirmResolve?.(saveAnyway)
    confirmResolve = undefined
  }

  const samePin = (a: null | Pin, b: null | Pin) =>
    a == null || b == null ? a === b : a.lat === b.lat && a.long === b.long && a.estimated === b.estimated
  // Past a pin conflict Mine replaces the device's pin, and Theirs shows it, so nothing is sent.
  const submitWithPin = (values: BlockFormInput) => {
    const was = conflicts ? conflicts.basis({ pin: seededPin }).pin : seededPin
    return submit(values, samePin(was, pinOf(committed, estimated)) ? {} : { pin: was })
  }
  // A pin moved after picking Theirs is Mine again; Theirs itself writes the device's pin, which is no move.
  $effect(() => pinConflict?.typed(pinOf(committed, estimated)))
  const pinConflict = $derived(
    conflicts?.view('pin', {
      set: (value) => {
        const pin = value as null | Pin
        committed = pin && { lat: pin.lat, long: pin.long }
        estimated = pin?.estimated ?? false
      },
      value: () => pinOf(committed, estimated),
    }),
  )

  // Same reason, for the reader who navigates away with the confirm still open.
  $effect(() => () => closeConfirm(false))
</script>

{#if step === 'pin'}
  <GeolocationPickerScreen
    mapData={picker.mapData}
    areaExtent={picker.areaExtent}
    initial={committed}
    title={m.blocks_add_setLocationTitle()}
    backLabel={title}
    onBack={() => (onLocationCommit != null ? back(cancelTo) : (step = 'form'))}
    onDone={(coords) => {
      // Move mode commits straight away; otherwise carry the pin back to the form to be saved.
      if (onLocationCommit != null) {
        const was = conflicts ? conflicts.basis({ pin: seededPin }).pin : seededPin
        onLocationCommit(coords, was && { lat: was.lat, long: was.long })
      } else {
        committed = coords
        step = 'form'
      }
    }}
  />
{:else}
  <Form {cancelTo} onBeforeSubmit={beforeSubmit} {store} submit={submitWithPin} {submitLabel} {title}>
    <BlockFormFields
      {area}
      {conflicts}
      {pinConflict}
      form={store}
      {locating}
      {estimated}
      location={committed}
      mapData={picker.mapData}
      onEstimatedChange={(value) => (estimated = value)}
      onPickLocation={() => (step = 'pin')}
      onRemove={() => (committed = null)}
      onUseCurrentLocation={() => (locating = true)}
    />
  </Form>

  <BlockGeolocationConfirm
    open={confirmOpen}
    title={editing ? m.blocks_edit_confirmTitle() : undefined}
    confirmLabel={editing ? m.blocks_edit_saveWithoutLocation() : undefined}
    onCancel={() => closeConfirm(false)}
    onConfirm={() => closeConfirm(true)}
    onPinNow={() => {
      closeConfirm(false)
      step = 'pin'
    }}
  />
{/if}
