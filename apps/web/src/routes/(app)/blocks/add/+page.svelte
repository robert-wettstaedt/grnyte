<script lang="ts">
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import ReopenParentless from '$lib/components/feedback/WriteOutcomes/ReopenParentless.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
</script>

<svelte:head>
  <title>{m.blocks_addBlock()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- A block refused for its sector: reached only from its refusal notice. -->
<ReopenParentless formOf={(id) => `${entityHref('areas', id)}/blocks/add`} kind="blocks" title={m.blocks_addBlock()} />
