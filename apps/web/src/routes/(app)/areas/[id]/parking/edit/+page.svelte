<script lang="ts">
  import { beforeNavigate } from '$app/navigation'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import { noEditPermission } from '$lib/components/forms/seed/gate/gate'
  import { rowNid, rowRef } from '$lib/entities/device/deviceId.svelte'
  import { addParkingSchema } from '$lib/entities/guidebook/area/model/dto'
  import { areaDetail } from '$lib/entities/guidebook/area/model/resources.svelte'
  import { addParking } from '$lib/entities/guidebook/area/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { coordsFromParams } from '$lib/map/base/map'
  import { createAreaPickerMapData } from '$lib/map/explore/exploreData.svelte'
  import GeolocationPicker from '$lib/map/picker/GeolocationPicker.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { canAddParking } from '@grnyte/shared/entities/guidebook/area/permissions'
  import { encodePath } from '@grnyte/shared/geo/polyline'
  import type { MapFocus } from '@grnyte/shared/map/camera'
  import StepPath from './StepPath.svelte'

  const global = getGlobalState()
  const areaId = $derived.by(rowNid('areas', () => page.params.id))
  const area = areaDetail(() => areaId)

  const areaHref = $derived(entityHref('areas', areaId))

  const denied = $derived.by(() => {
    const data = area.data
    if (data == null || canAddParking(global.userRegions, data)) {
      return undefined
    }
    const view = { href: areaHref, label: m.areas_viewArea() }
    // Not a permission problem when it is not a sector: parking hangs off one.
    return data.type === 'sector'
      ? noEditPermission(view)
      : { description: m.areas_parkingNeedsSectorBody(), primaryAction: view, title: m.areas_parkingNeedsSectorTitle() }
  })

  // The same blocks/areas/parking the /explore map renders, framed on the area's blocks.
  const picker = createAreaPickerMapData(
    () => areaId,
    () => global.user?.id,
  )

  // Location handed over by the quick-create map flow: frames the picker there, so the
  // map-centre pin starts on the pressed point.
  const prefill = $derived(coordsFromParams(page.url.searchParams))

  // Step 1 form state, kept here so it survives the per-step remount of StepPlace.
  let mode = $state<'coordinates' | 'map'>('map')
  let latText = $state('')
  let lngText = $state('')
  let picked = $state<null | { lat: number; long: number }>(null)
  // Whether the reader has actually moved the pin or typed a coordinate. NOT `picked != null`:
  // `picked` mirrors the map centre, so it is set the moment the picker frames itself and every
  // visit would have counted as an unsaved edit.
  let touched = $state(false)
  // The parking committed when advancing to step 2, so StepPlace reframes there on return.
  // Deliberately the initial value only: the effect below re-seeds it when the area changes.
  // svelte-ignore state_referenced_locally
  let placedCenter = $state<[number, number] | null>(prefill == null ? null : [prefill.lat, prefill.long])

  // Step 2: the walking path as [lat, lng] points, starting at the parking. The path is
  // optional (save works with none); the encoded form is mirrored into the store.
  let pathPoints = $state<[number, number][]>([])
  const encodedPath = $derived(pathPoints.length >= 2 ? encodePath(pathPoints) : '')

  // The wizard's position, bound so the reset can return it to step 1. Left behind, the next
  // area opens on the last step with nothing placed and Save posts empty coordinates.
  let step = $state(0)

  // Every value lives in component state above, so the store copies it rather than reading inputs.
  const store = createFormStore(addParkingSchema)
  $effect(() => {
    store.fields.set({
      areaId: area.data == null ? String(areaId) : rowRef(area.data),
      lat: picked == null ? '' : String(picked.lat),
      long: picked == null ? '' : String(picked.long),
      path: encodedPath,
    })
  })

  // The steps are local state, not history entries, so the platform's back gesture leaves the whole
  // wizard where the header's control only steps back one. Confirm rather than discard silently.
  const dirty = $derived(touched || pathPoints.length > 0)
  let saved = false
  const onSubmitted = () => {
    saved = true
  }

  // Two ways a save leaves, and neither is the reader abandoning anything: the handler's redirect,
  // raised from inside `submit()` while the form is still pending, and the exit `Form` issues after
  // `onSubmitted`. A submit that FAILS clears `pending` without setting `saved`, so the guard
  // re-arms on its own rather than staying disabled for the rest of the session.
  beforeNavigate((navigation) => {
    if (saved) return
    if (dirty && !confirm(m.form_leaveConfirm())) {
      navigation.cancel()
    }
  })

  // Per area, or one area's placed pin follows the reader to the next area's form.
  const seed = () => {
    saved = false
    step = 0
    mode = 'map'
    latText = ''
    lngText = ''
    picked = null
    touched = false
    placedCenter = prefill == null ? null : [prefill.lat, prefill.long]
    pathPoints = []
    return {}
  }

  // Leaving the place step: seed the path at the parking, keeping any waypoints already traced.
  const seedPath = () => {
    if (picked == null) return
    placedCenter = [picked.lat, picked.long]
    pathPoints = [[picked.lat, picked.long], ...pathPoints.slice(1)]
  }

  // Frame step 2 on both the parking and the area, so the trail's ends are visible.
  const pathFocus = $derived.by<MapFocus | null>(() => {
    if (picked == null) return null
    const areaExtent = picker.areaExtent
    const lats = [picked.lat]
    const lngs = [picked.long]
    if (areaExtent != null) {
      lats.push(areaExtent[0], areaExtent[2])
      lngs.push(areaExtent[1], areaExtent[3])
    }
    return { extent: [Math.min(...lats), Math.min(...lngs), Math.max(...lats), Math.max(...lngs)] }
  })
</script>

<svelte:head>
  <title>{m.areas_addParkingLocation()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<Form
  fill
  {onSubmitted}
  bind:step
  cancelTo={areaHref}
  {denied}
  {store}
  submit={addParking}
  {seed}
  submitLabel={m.common_save()}
  title={m.areas_addParkingLocation()}
  steps={[
    { body: placeStep, canContinue: picked != null, label: m.parking_stepPlace(), onContinue: seedPath },
    { body: pathStep, label: m.parking_stepPath() },
  ]}
  waitFor={[{ notFound: m.areas_notFound(), resource: area, whole: false }]}
>
  <!-- What the store submits, rendered so the seed is observable. -->
  <input {...store.fields.areaId.as('hidden')} />
  <input {...store.fields.lat.as('hidden')} />
  <input {...store.fields.long.as('hidden')} />
</Form>

{#snippet placeStep()}
  <GeolocationPicker
    mapData={picker.mapData}
    areaExtent={picker.areaExtent}
    {placedCenter}
    bind:mode
    bind:latText
    bind:lngText
    bind:picked
    onedit={() => (touched = true)}
  />
{/snippet}

{#snippet pathStep()}
  <StepPath mapData={picker.mapData} {pathFocus} bind:pathPoints />
{/snippet}
