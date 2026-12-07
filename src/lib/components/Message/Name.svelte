<script lang="ts">
  // A name inside a sentence, or a word-wide pulse while its row is still syncing.
  const { value }: { value: string | undefined } = $props()
</script>

{#if value == null || value.length === 0}
  <span class="bg-surface-200-800 inline-block h-3 w-20 animate-pulse rounded align-middle"></span>
{:else}
  <strong class="font-semibold">{value}</strong>
{/if}
