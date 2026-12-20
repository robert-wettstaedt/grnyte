<script lang="ts">
  import MarkdownEditor from '$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte'
  import type { FormStore } from '$lib/components/forms/core/store.svelte'
  import ConflictStrip from '$lib/components/forms/fields/conflict/ConflictStrip.svelte'
  import FieldWrapper from '$lib/components/forms/fields/wrapper/FieldWrapper.svelte'
  import type { Conflicts, ConflictView } from '$lib/components/forms/seed/conflicts.svelte'
  import EditKeys from '$lib/components/forms/seed/EditKeys.svelte'
  import Breadcrumb from '$lib/components/shell/page/Breadcrumb.svelte'
  import type { AreaDetail } from '$lib/entities/guidebook/area/model/dto'
  import type { MapData } from '$lib/map/base/types'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import BlockGeolocationField from '../geolocation/BlockGeolocationField.svelte'
  import type { BlockFormInput } from '../model/dto'

  type Coords = { lat: number; long: number }

  // Shared body for the add/edit block forms: location breadcrumb, optional name, and the
  // recommended location field. The surrounding chrome (header, submit) lives in `Form`;
  // location state + actions are owned by the parent (`BlockForm`). Mirrors AreaFormFields.
  interface Props {
    /** The sector the block belongs to. */
    area: AreaDetail
    /** On an edit form: the fields someone else changed meanwhile. */
    conflicts?: Conflicts
    /** The pin is a rough guess ("?" on the map), not a confirmed spot. */
    estimated: boolean
    form: FormStore<BlockFormInput, unknown>
    locating: boolean
    location: Coords | null
    mapData: MapData
    onEstimatedChange: (estimated: boolean) => void
    onPickLocation: () => void
    onRemove: () => void
    onUseCurrentLocation: () => void
    /** Someone else moved the pin meanwhile. */
    pinConflict?: ConflictView
  }

  const {
    area,
    conflicts,
    estimated,
    form,
    locating,
    location,
    mapData,
    onEstimatedChange,
    onPickLocation,
    onRemove,
    onUseCurrentLocation,
    pinConflict,
  }: Props = $props()

  const global = getGlobalState()
</script>

<input {...form.fields.areaId.as('hidden')} />
<input {...form.fields.lat.as('hidden')} />
<input {...form.fields.long.as('hidden')} />
<input {...form.fields.estimated.as('hidden')} />

<EditKeys id={form.fields.id} />

<Breadcrumb {area} includeSelf userRegions={global.userRegions} />

<ConflictStrip {conflicts} />

<FieldWrapper
  class="space-y-2.5"
  conflict={conflicts?.view('name', form.fields.name)}
  field={form.fields.name}
  hint={m.blocks_add_nameHint()}
  id="block-name"
  label={m.blocks_add_nameLabel()}
>
  {#snippet children(props)}
    <input
      {...form.fields.name.as('text')}
      {...props}
      autocapitalize="words"
      autocomplete="off"
      class="border-surface-300-700 bg-surface-100-900 focus:border-primary-500 w-full rounded-xl border px-4 py-3.5 text-base font-semibold tracking-tight focus:ring-0 focus:outline-none"
      enterkeyhint="done"
      placeholder={m.blocks_add_namePlaceholder()}
    />
  {/snippet}
</FieldWrapper>

<BlockGeolocationField
  conflictView={pinConflict}
  conflict={pinConflict && {
    other: pinConflict.other as null | { lat: number; long: number },
    side: pinConflict.side,
  }}
  {location}
  {mapData}
  {locating}
  {estimated}
  {onUseCurrentLocation}
  {onPickLocation}
  {onRemove}
  {onEstimatedChange}
/>

<!-- `regionFk` scopes the entity-reference picker. A block always hangs off a sector, so it comes
     straight off the area rather than through AreaFormFields' top-level-area fallback. -->
<FieldWrapper
  class="space-y-2.5"
  conflict={conflicts?.view('description', form.fields.description)}
  field={form.fields.description}
  hint={m.editor_descriptionHint()}
  id="block-description"
  label={m.editor_descriptionLabel()}
>
  {#snippet children(props)}
    <MarkdownEditor
      {...form.fields.description.as('text')}
      {...props}
      placeholder={m.editor_placeholder()}
      regionFk={area.regionFk}
    />
  {/snippet}
</FieldWrapper>
