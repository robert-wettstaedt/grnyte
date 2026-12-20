<script lang="ts">
  import { resolve } from '$app/paths'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Row from '$lib/components/display/entity/EntityRow/row/Row.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { remoteResource } from '$lib/components/feedback/QueryState/remoteResource'
  import { resolveErrorMessage } from '$lib/components/forms/validation/issue'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import type { RegionSummary } from '$lib/entities/membership/region/admin/stats'
  import { listAllRegions } from '$lib/entities/membership/region/admin/stats.remote'
  import { m } from '$lib/paraglide/messages'
  import { now } from '$lib/ui/device/now.svelte'
  import { timeAgo } from '$lib/ui/i18n/ago.svelte'
  import { back } from '$lib/ui/navigation/navigation.svelte'

  // Created outside a $derived: the query takes no arguments, so nothing can change it. Kept
  // alongside the resource because only it carries the status a refusal has to be told apart by.
  const query = listAllRegions()
  const regions = remoteResource(query)

  const lastActive = (at: number | undefined) => (at == null ? m.regions_statsNoActivity() : timeAgo(at))

  // How long reports have waited, never what they say: the operator reads no report.
  const reportAges = ({ oldestReportAt, openReports, youngestReportAt }: RegionSummary) => {
    const age = (at: number | undefined) => timeAgo(at ?? now())
    if (openReports === 0) return ''
    return openReports === 1
      ? ` · ${m.reports_statsOne({ age: age(oldestReportAt) })}`
      : ` · ${m.reports_statsMany({ count: openReports, newest: age(youngestReportAt), oldest: age(oldestReportAt) })}`
  }
</script>

<svelte:head>
  <title>{m.regions_statsAll()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<PageHeader onback={() => back(resolve('/settings'))} title={m.regions_statsAll()} />

<div class="container mx-auto max-w-2xl px-4 py-8 pb-24 md:pb-8">
  <QueryState resource={regions}>
    {#snippet error()}
      <div class="card preset-tonal-error px-4 py-3 text-sm" role="alert">
        {resolveErrorMessage(query.error)}
      </div>
    {/snippet}

    {#snippet ready(rows)}
      <!-- An entity listing, not a settings row: the name leads and its numbers sit on their own
           line, so a long one never competes with the name for the same line. -->
      <div class="space-y-2">
        {#each rows as region (region.id)}
          <Row
            description="{m.regions_members()}: {region.members} · {lastActive(region.lastActivityAt)}{reportAges(
              region,
            )}"
            href={resolve('/(app)/regions/[regionId]/stats', { regionId: String(region.id) })}
            title={region.name}
          />
        {/each}
      </div>
    {/snippet}
  </QueryState>
</div>
