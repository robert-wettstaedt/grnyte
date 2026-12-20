<script lang="ts">
  import type { FormStore } from '$lib/components/forms/core/store.svelte'
  import ConflictStrip from '$lib/components/forms/fields/conflict/ConflictStrip.svelte'
  import FieldWrapper from '$lib/components/forms/fields/wrapper/FieldWrapper.svelte'
  // Stands in for the route fields in jsdom: the name field, and the grade and tags seeded from `route` at mount
  // as the real fields seed them (so a restore has to come through `route`, not the form's seed).
  import type { Conflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import type { RouteDetail, RouteFormInput } from '../model/dto'

  const {
    conflicts,
    form,
    route,
  }: { conflicts?: Conflicts; form: FormStore<RouteFormInput, unknown>; route?: RouteDetail } = $props()

  // svelte-ignore state_referenced_locally
  const seed = route
  $effect(() => {
    form.fields.gradeFk.set(seed?.rawGradeFk == null ? '' : String(seed.rawGradeFk))
    form.fields.tags.set([...(seed?.tags ?? [])])
  })
</script>

<ConflictStrip {conflicts} />

<FieldWrapper
  conflict={conflicts?.view('name', form.fields.name)}
  field={form.fields.name}
  id="route-name"
  label="Route name"
  required
>
  {#snippet children(props)}
    <input {...form.fields.name.as('text')} {...props} />
  {/snippet}
</FieldWrapper>
