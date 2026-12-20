<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { m } from '$lib/paraglide/messages'

  /** A row made on this device and not on the server yet. */
  interface Props {
    class?: string
  }

  const { class: className = '' }: Props = $props()
</script>

<span class="badge preset-tonal-warning flex-none gap-1 text-[11px] font-semibold {className}">
  <Icon name="cloud-off" size={12} />
  <!-- Icon only on a phone, so the name beside it keeps its room. -->
  <span class="sr-only sm:not-sr-only">{m.queued_notUploaded()}</span>
</span>
