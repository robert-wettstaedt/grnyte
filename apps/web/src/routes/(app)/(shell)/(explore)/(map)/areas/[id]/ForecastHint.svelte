<!-- Tells an admin that the forecast exists, until it is on in this region or the card was dismissed. -->
<script lang="ts">
  import { resolve } from '$app/paths'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import { m } from '$lib/paraglide/messages'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { storage } from '$lib/ui/device/storage'
  import { canEditRegion } from '@grnyte/shared/entities/membership/region/permissions'
  import { slide } from 'svelte/transition'

  const { regionFk }: { regionFk: number } = $props()

  const global = getGlobalState()
  const region = $derived(global.userRegions.find((membership) => membership.regionFk === regionFk))

  // One key for the device, not one per region: dismissed once, an admin knows that the feature exists.
  const storageKey = `${PUBLIC_APPLICATION_NAME}:forecastHint`
  let dismissed = $state(storage.get(storageKey) != null)

  // `synced`: until the region row is here, its settings read as off.
  const show = $derived(
    !dismissed && region?.synced === true && !region.settings.forecast && canEditRegion(global.userRegions, regionFk),
  )

  const dismiss = () => {
    storage.set(storageKey, '1')
    dismissed = true
  }
</script>

{#if show}
  <!-- Dashed like the push prompt: an offer, not one of the page's own cards. -->
  <div
    class="border-surface-300-700 flex items-start gap-3 rounded-2xl border border-dashed p-4"
    out:slide={{ duration: motion() }}
  >
    <span class="preset-tonal-primary grid size-10 flex-none place-items-center rounded-xl">
      <Icon name="cloud" size={20} />
    </span>
    <div class="min-w-0 flex-1">
      <p class="text-surface-950-50 font-semibold">{m.forecast_hintTitle()}</p>
      <p class="text-surface-600-400 text-sm text-pretty">{m.forecast_hintBody()}</p>
      <div class="mt-3 flex flex-wrap gap-2">
        <a
          class="btn preset-filled-primary-500 px-3 text-sm"
          href={resolve('/(app)/regions/[regionId]/forecast', { regionId: String(regionFk) })}
        >
          {m.forecast_hintOpen()}
        </a>
        <button type="button" class="btn preset-tonal-surface px-3 text-sm" onclick={dismiss}>
          {m.forecast_hintDismiss()}
        </button>
      </div>
    </div>
  </div>
{/if}
