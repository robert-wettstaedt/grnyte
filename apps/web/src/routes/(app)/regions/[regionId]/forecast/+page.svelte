<script lang="ts">
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import SettingSwitch from '$lib/components/controls/SettingSwitch.svelte'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import Attribution from '$lib/entities/guidebook/attributes/forecast/detail/Attribution.svelte'
  import { regionAdminScreen } from '$lib/entities/membership/region/admin/adminScreen.svelte'
  import { setRegionForecast } from '$lib/entities/membership/region/write/writes'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import RegionAdminRequired from '../RegionAdminRequired.svelte'
  import RegionScreen from '../RegionScreen.svelte'

  const screen = regionAdminScreen()
  const regionHref = $derived(entityHref('regions', screen.regionId))
</script>

<svelte:head>
  <title>{m.forecast_title()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#if !screen.isAdmin}
  <RegionScreen backTo={regionHref} title={m.forecast_title()}>
    <RegionAdminRequired regionId={screen.regionId} />
  </RegionScreen>
{:else if screen.membership?.synced !== true}
  <!-- Until the region row is here its setting reads as off, and a tap would act on that. -->
  <RegionScreen backTo={regionHref} title={m.forecast_title()} />
{:else}
  <PageHeader onback={() => back(regionHref)} title={m.forecast_title()} />

  <div class="container mx-auto flex max-w-2xl flex-col gap-3 px-4 py-8 pb-24 md:pb-8">
    <div class="border-surface-200-800 rounded-xl border">
      <SettingSwitch
        checked={screen.membership.settings.forecast}
        hint={m.forecast_switchHint()}
        label={m.forecast_switch()}
        onchange={(on) => setRegionForecast(screen.regionId, on)}
      />
    </div>
    <p class="text-surface-600-400 text-sm text-pretty">{m.forecast_sent()}</p>
    <p class="text-sm"><Attribution /></p>
  </div>
{/if}
