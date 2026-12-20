<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import FieldWrapper from '$lib/components/forms/fields/wrapper/FieldWrapper.svelte'
  import { m } from '$lib/paraglide/messages'
  import type { MoveKind } from '../move/moves'
  import MoveSheet from '../move/MoveSheet.svelte'

  // Where a create refused for its parent goes instead: empty and required until a place is picked.
  interface Props {
    /** Why it has no place: the refusal, shown as this row's error. */
    issue?: string
    kind: MoveKind
    /** What is placed, for the sheet's title. */
    name: string
    onpicked: (place: { id: null | number; name: string }) => void
    /** The place picked, while it stays on this screen. */
    picked?: string
    regionFk: number
  }

  const { issue, kind, name, onpicked, picked, regionFk }: Props = $props()

  let open = $state(false)
  const field = { issues: () => (issue == null ? undefined : [{ message: issue, path: [] }]) }
</script>

<FieldWrapper {field} id="belongs-to" label={m.form_belongsTo()} required>
  {#snippet children(attributes)}
    <button
      {...attributes}
      class="btn preset-outlined-surface-300-700 w-full justify-between active:scale-[0.97]"
      onclick={() => (open = true)}
      type="button"
    >
      <span class={picked == null ? 'text-surface-600-400' : ''}>{picked ?? m.form_pickParent()}</span>
      <Icon name="chevron-right" size={16} />
    </button>
  {/snippet}
</FieldWrapper>

<MoveSheet bind:open from={null} ids={[]} {kind} {name} {onpicked} {regionFk} />
