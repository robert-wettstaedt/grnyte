<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import type { ComponentProps } from 'svelte'
  import { conflictInset } from '../../seed/conflicts.svelte'
  import ConflictNote from './ConflictNote.svelte'

  const hourAgo = new Date(Date.now() - 3_600_000).toISOString()
  const view = {
    at: hourAgo,
    by: 4,
    offline: true,
    other: null,
    pick: () => {},
    side: 'mine' as const,
    theirsReady: true,
    typed: () => {},
  }

  const { Story } = defineMeta({
    args: { author: { id: 4, name: 'Mara Lindqvist' }, view, you: false },
    component: ConflictNote,
    parameters: { layout: 'padded' },
    render: template,
    title: 'Forms/ConflictNote',
  })
</script>

{#snippet template(args: Omit<ComponentProps<typeof ConflictNote>, 'label'>)}
  <div class={['max-w-sm', conflictInset]}>
    <ConflictNote {...args}>
      {#snippet label()}
        <span class="text-surface-700-300 text-sm font-semibold">Your grade</span>
      {/snippet}
    </ConflictNote>
  </div>
{/snippet}

<Story name="Named, offline" />

<Story name="Named, while editing" args={{ view: { ...view, offline: false } }} />

<Story name="Someone else" args={{ author: { id: null, name: 'Someone else' }, view: { ...view, by: null } }} />

<Story name="You" args={{ you: true }} />

<Story name="Theirs picked" args={{ view: { ...view, side: 'theirs' } }} />

<!-- The row is still pending: their copy is not on the device yet. -->
<Story name="Theirs not here yet" args={{ view: { ...view, theirsReady: false } }} />

<Story name="Unknown time" args={{ view: { ...view, at: null } }} />
