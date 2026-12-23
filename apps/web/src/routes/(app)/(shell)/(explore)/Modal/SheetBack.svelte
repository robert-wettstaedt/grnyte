<!-- The Back button a sub-page puts in the sheet's header; `to` is where it leads without a page to go back to. -->
<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { m } from '$lib/paraglide/messages'
  import { back } from '$lib/ui/navigation/navigation.svelte'

  const { to }: { to: Parameters<typeof back>[0] } = $props()
</script>

<button class="btn-icon preset-filled-surface-200-800" onclick={() => back(to)} title={m.common_back()}>
  <Icon name="arrow-left" />
</button>
