<script lang="ts">
  import type { RemoteFormIssue } from '@sveltejs/kit'
  import { tick, type Snippet } from 'svelte'
  import type { ClassValue, HTMLAttributes } from 'svelte/elements'
  import type { ConflictView } from '../conflicts.svelte'
  import FieldConflict from './FieldConflict.svelte'
  import FormHint from './FormHint.svelte'
  import OptionalBadge from './OptionalBadge.svelte'

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
    children: Snippet<[HTMLAttributes<HTMLElement>]>
    class?: ClassValue
    /** Someone else changed this field meanwhile: who, and the Mine | Theirs switch. */
    conflict?: ConflictView
    /** A store field (or list/object container): its issues are read. */
    field: { issues(): RemoteFormIssue[] | undefined }
    hint?: string
    label?: string
    required?: boolean
  }

  const { children, conflict, field, hint, id, label, required, ...rest }: Props = $props()

  const issues = $derived(field.issues() ?? [])
  // Read off the control, then told once the form's own listener (which runs after this one) has updated the store.
  const edited = (event: Event) => {
    const value = String((event.target as HTMLInputElement).value)
    void tick().then(() => conflict?.typed(value))
  }
</script>

<div {...rest} onchange={edited} oninput={edited}>
  {#if label}
    <label class="text-surface-700-300 mb-1.5 flex items-center gap-2 text-sm font-semibold" for={id}>
      {label}

      {#if !required}
        <OptionalBadge />
      {/if}
    </label>
  {/if}

  {#if conflict}
    <FieldConflict view={conflict} />
  {/if}

  {@render children({
    'aria-invalid': issues.length === 0 ? undefined : 'true',
    ...(id == null
      ? {}
      : {
          'aria-describedby': hint == null ? undefined : `${id}-hint`,
          'aria-errormessage': issues.length === 0 ? undefined : `${id}-error`,
          id,
        }),
  })}

  <FormHint {hint} {id} {issues} />
</div>
