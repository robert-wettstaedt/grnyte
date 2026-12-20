<script lang="ts">
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import ConflictStrip from '$lib/components/forms/fields/conflict/ConflictStrip.svelte'
  import FieldWrapper from '$lib/components/forms/fields/wrapper/FieldWrapper.svelte'
  import { createConflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import { seedOnKeyChange } from '$lib/components/forms/seed/seed.svelte'
  import { wasOf } from '$lib/components/forms/seed/was'
  import { regionAdminScreen } from '$lib/entities/membership/region/admin/adminScreen.svelte'
  import { regionActionSchema, type RegionActionInput } from '$lib/entities/membership/region/model/dto'
  import { updateRegion } from '$lib/entities/membership/region/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { toaster } from '$lib/ui/context/toast/toast'
  import RegionAdminRequired from '../RegionAdminRequired.svelte'
  import RegionScreen from '../RegionScreen.svelte'

  const screen = regionAdminScreen()
  const store = createFormStore(regionActionSchema)
  const conflicts = createConflicts(() => screen.membership?.synced === true && { name: screen.membership.name })
  let seeded = { name: '' }

  // Keyed on `synced`: a membership can land before the region it names, seeding '' under a
  // field the schema rejects. `Form` stays the route's direct child, or its sticky header breaks.
  seedOnKeyChange(
    () => (screen.membership?.synced === true ? screen.regionId : undefined),
    () => {
      // Narrowing only: the key above is undefined whenever the membership is.
      if (screen.membership == null) return
      seeded = { name: screen.membership.name }
      store.fields.set({ id: String(screen.regionId), name: screen.membership.name })
    },
  )

  const submit = (values: RegionActionInput) =>
    updateRegion(values, wasOf(conflicts.basis(seeded), values, ['name'])).catch(conflicts.note)

  const onSubmitted = () => {
    toaster.create({ title: m.common_saved(), type: 'success' })
  }
</script>

<svelte:head>
  <title>{m.settings_changeRegionName()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#if !screen.isAdmin}
  <RegionScreen backTo={entityHref('regions', screen.regionId)} title={m.settings_changeRegionName()}>
    <RegionAdminRequired regionId={screen.regionId} />
  </RegionScreen>
{:else}
  <Form
    {store}
    {submit}
    cancelTo={entityHref('regions', screen.regionId)}
    {onSubmitted}
    submitLabel={m.common_save()}
    title={m.settings_changeRegionName()}
  >
    <input {...store.fields.id.as('hidden')} />
    <ConflictStrip {conflicts} />
    <!-- fallow-ignore-next-line code-duplication -- the new-region form's name field, with a conflict and no hint -->
    <FieldWrapper
      field={store.fields.name}
      id="region-name"
      label={m.settings_regionName()}
      required
      conflict={conflicts.view('name', store.fields.name)}
    >
      {#snippet children(props)}
        <input
          {...store.fields.name.as('text')}
          {...props}
          {@attach (node) => node.focus()}
          autocomplete="off"
          autocorrect="off"
          enterkeyhint="done"
          class="input bg-surface-50-950"
        />
      {/snippet}
    </FieldWrapper>
  </Form>
{/if}
