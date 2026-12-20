<script lang="ts">
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import ReopenParentless from '$lib/components/feedback/WriteOutcomes/ReopenParentless.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
</script>

<svelte:head>
  <title>{m.routes_addRoute()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<!-- A route refused for its block: reached only from its refusal notice. -->
<ReopenParentless formOf={(id) => `${entityHref('blocks', id)}/routes/add`} kind="routes" title={m.routes_addRoute()} />
