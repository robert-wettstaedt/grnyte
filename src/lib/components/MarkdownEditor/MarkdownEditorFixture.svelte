<script lang="ts">
  /* eslint-disable svelte/prefer-writable-derived -- a derived would not take the effect path */
  import MarkdownEditor from './MarkdownEditor.svelte'

  const { shown, value }: { shown: boolean; value: string } = $props()

  // Written from an effect, so Svelte removes the editor from inside the `{#if}` block itself.
  // svelte-ignore state_referenced_locally
  let visible = $state(shown)
  $effect(() => {
    visible = shown
  })
</script>

{#if visible}
  <MarkdownEditor {value} />
{/if}
