<script lang="ts">
  import { resolve } from '$app/paths'
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import SettingSection from '$lib/components/controls/SettingSection.svelte'
  import StatTile from '$lib/components/display/visual/StatTile.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import { remoteResource } from '$lib/components/feedback/QueryState/remoteResource'
  import { resolveErrorMessage } from '$lib/components/forms/validation/issue'
  import PageHeader from '$lib/components/shell/page/PageHeader.svelte'
  import GradeHistogram from '$lib/entities/guidebook/attributes/grade/chart/GradeHistogram.svelte'
  import { regionStats } from '$lib/entities/membership/region/admin/stats.remote'
  import { assignableRoles } from '$lib/entities/membership/rolePermission/model/dto'
  import { roleLabel } from '$lib/entities/membership/rolePermission/model/mapper'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { timeAgo } from '$lib/ui/i18n/ago.svelte'
  import { back } from '$lib/ui/navigation/navigation.svelte'
  import { fade } from 'svelte/transition'
  import ActivityChart from './ActivityChart.svelte'

  // Global state only for the grades and the reader's scale, which are reference data. Everything
  // about the region comes from the query: an app admin syncs none of that region's rows.
  const global = getGlobalState()

  const regionId = $derived(Number(page.params.regionId))
  // The query is kept alongside the resource: only it carries the status, and a refusal has to read
  // as a refusal rather than as something having gone wrong.
  const query = $derived(regionStats({ regionFk: regionId }))
  const stats = $derived(remoteResource(query))

  // The overview for a member; `/settings` for anyone else. Not `/regions`, which is app-admin
  // only: a refused viewer pressing back would land on a second refusal.
  // `userRegions` is the viewer's own membership, not region data, which is why this page may read it.
  const backHref = $derived(
    global.userRegions.some((region) => region.regionFk === regionId)
      ? entityHref('regions', regionId)
      : resolve('/settings'),
  )

  const duration = $derived(motion(150))

  // Admin first, the way a member list is read.
  const roles = [...assignableRoles].reverse()

  const count = $derived(new Intl.NumberFormat(getLocale()))
  const monthName = $derived(new Intl.DateTimeFormat(getLocale(), { month: 'long', timeZone: 'UTC', year: 'numeric' }))

  // Neither chart draws a value axis, so a picked bar has to say its own number somewhere. Both
  // read out in their section header, which is already on screen and does not move when it fills.
  let pickedGrade = $state<null | { count: number; label: string }>(null)
  let pickedMonth = $state<null | { count: number; month: number }>(null)

  // Two tiles a row on a phone, three from `sm`.
  const grid = 'grid grid-cols-2 gap-3 sm:grid-cols-3'
  // Members is four tiles: at three across the last one sits alone on a row of its own.
  const gridFour = 'grid grid-cols-2 gap-3 sm:grid-cols-4'
</script>

<svelte:head>
  <title>{stats.data?.name ?? m.regions_stats()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<PageHeader onback={() => back(backHref)} title={stats.data?.name ?? m.regions_stats()} />

<div class="container mx-auto max-w-3xl px-4 py-8 pb-24 md:pb-8">
  <QueryState resource={stats}>
    {#snippet error()}
      <div class="card preset-tonal-error px-4 py-3 text-sm" role="alert" in:fade={{ duration }}>
        {resolveErrorMessage(query.error)}
      </div>
    {/snippet}

    {#snippet ready(data)}
      {@const active = roles.reduce((total, role) => total + data.members[role], 0)}

      <div class="space-y-8">
        <SettingSection title={m.regions_members()}>
          {#snippet aside()}
            {#if data.maxMembers > 0}
              <span class="text-surface-600-400 text-xs">
                {m.regions_seatsUsed({ total: data.maxMembers, used: active + data.pendingInvitations })}
              </span>
            {/if}
          {/snippet}

          <dl class={gridFour}>
            {#each roles as role (role)}
              <StatTile label={roleLabel(role)} value={count.format(data.members[role])} />
            {/each}

            <StatTile label={m.regions_statsPending()} value={count.format(data.pendingInvitations)} />
          </dl>
        </SettingSection>

        <SettingSection title={m.regions_statsGuidebook()}>
          <dl class={grid}>
            <StatTile label={m.regions_statsSectors()} value={count.format(data.sectors)} />
            <StatTile label={m.regions_statsBlocks()} value={count.format(data.blocks)} />
            <StatTile label={m.regions_statsRoutes()} value={count.format(data.routes)} />
            <StatTile label={m.regions_statsUngraded()} value={count.format(data.ungraded)} />
            <StatTile label={m.regions_statsNoTopo()} value={count.format(data.routesWithoutTopo)} />
            <StatTile label={m.regions_statsNoCoordinates()} value={count.format(data.blocksWithoutCoordinates)} />
          </dl>
        </SettingSection>

        <SettingSection title={m.regions_statsMedia()}>
          <dl class={grid}>
            <StatTile label={m.regions_statsPhotos()} value={count.format(data.photos)} />
            <StatTile label={m.regions_statsVideos()} value={count.format(data.videos)} />
          </dl>
        </SettingSection>

        {#if data.routes > 0}
          <SettingSection title={m.regions_statsRoutesByGrade()}>
            {#snippet aside()}
              {#if pickedGrade != null}
                <span class="text-surface-600-400 text-xs" in:fade={{ duration }}>
                  {pickedGrade.label} · {m.routes_routesCount({ count: pickedGrade.count })}
                </span>
              {/if}
            {/snippet}

            <div class="border-surface-200-800 bg-surface-50-950 rounded-xl border p-4">
              <GradeHistogram
                countByGrade={data.gradeCounts}
                grades={global.grades}
                gradingScale={global.gradingScale}
                onselect={(bar) => (pickedGrade = bar == null ? null : { count: bar.count, label: bar.label })}
                ungraded={data.ungraded}
              />
            </div>
          </SettingSection>
        {/if}

        <SettingSection title={m.regions_statsActivity()}>
          {#snippet aside()}
            {#if pickedMonth != null}
              <span class="text-surface-600-400 text-xs" in:fade={{ duration }}>
                {monthName.format(pickedMonth.month)} · {m.regions_statsActivityCount({ count: pickedMonth.count })}
              </span>
            {/if}
          {/snippet}

          <dl class={grid}>
            <StatTile
              label="{m.regions_statsAscents()} ({m.regions_statsAllTime()})"
              value={count.format(data.ascents)}
            />
            <StatTile
              label="{m.regions_statsContributors()} ({m.regions_statsLastMonths()})"
              value={count.format(data.contributors)}
            />

            <!-- Never `createdAt` under the "last activity" label: a blank reads as a bug and a
                 stand-in date reads as a lie, so the label changes with the value. -->
            {#if data.lastActivityAt != null}
              <StatTile animate label={m.regions_statsLastActivity()} value={timeAgo(data.lastActivityAt)} />
            {:else}
              <StatTile animate label={m.regions_createdAt()} value={timeAgo(data.createdAt)} />
            {/if}
          </dl>

          <div class="border-surface-200-800 bg-surface-50-950 rounded-xl border p-4">
            <ActivityChart
              caption={data.lastActivityAt == null ? m.regions_statsNoActivity() : m.regions_statsActivityHint()}
              months={data.activityByMonth}
              onselect={(picked) => (pickedMonth = picked)}
            />
          </div>
        </SettingSection>
      </div>
    {/snippet}
  </QueryState>
</div>
