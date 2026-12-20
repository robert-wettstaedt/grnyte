<script lang="ts">
  import { resolve } from '$app/paths'
  import RelativeTime from '$lib/components/display/text/RelativeTime.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import QueryState from '$lib/components/feedback/QueryState/QueryState.svelte'
  import Modal from '$lib/components/overlay/Modal/Modal.svelte'
  import { userContributionCount } from '$lib/entities/feed/event/emit/events.remote'
  import { userFirstAscensionists } from '$lib/entities/guidebook/attributes/firstAscensionist/model/resources.svelte'
  import GradeHistogram from '$lib/entities/guidebook/attributes/grade/chart/GradeHistogram.svelte'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import MediaLightbox from '$lib/entities/guidebook/file/media/viewer/MediaLightbox.svelte'
  import { routeList, routesByIds } from '$lib/entities/guidebook/route/model/resources.svelte'
  import type { UserAscentDetail } from '$lib/entities/logbook/ascent/model/dto'
  import { userAscentDetailList } from '$lib/entities/logbook/ascent/model/resources.svelte'
  import AscentRow from '$lib/entities/logbook/ascent/summary/AscentRow.svelte'
  import { deriveProjects, type ProjectRoute } from '$lib/entities/logbook/ascent/summary/projects'
  import { dayCounts, groupSessions } from '$lib/entities/logbook/ascent/summary/sessions'
  import { deriveStats, gradeCounts } from '$lib/entities/logbook/ascent/summary/stats'
  import { ascentStatusByRoute } from '$lib/entities/logbook/ascent/type/status'
  import ContributionCalendar from '$lib/entities/membership/user/profile/ContributionCalendar.svelte'
  import { entityHref } from '$lib/entities/ref/href'
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { expectingMore, summaryOf } from '$lib/sync/resource/resource.svelte'
  import { refusalsAnswered } from '$lib/ui/connectivity/engine'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { dayAgo } from '$lib/ui/i18n/ago.svelte'
  import { locationCrumb } from './crumbs'
  import ProfileFavorites from './lists/ProfileFavorites.svelte'
  import ProfileRouteList from './lists/ProfileRouteList.svelte'
  import SectionHeading from './lists/SectionHeading.svelte'
  import ProfileHeader from './ProfileHeader.svelte'

  interface Props {
    /** The signed-in user viewing their own profile. */
    isSelf: boolean
    /** When set (public profile), the header shows a back button. */
    onBack?: () => void
    userId: number
    username: string
  }

  const { isSelf, onBack, userId, username }: Props = $props()
  const global = getGlobalState()

  const ascents = userAscentDetailList(() => userId)
  // Guidebook contributions (areas/blocks/routes edited), counted server-side
  // rather than syncing the whole audit log only for a headline number.
  const contributions = $derived(userContributionCount(userId))

  const sessions = $derived(groupSessions(ascents.data))
  const calendarCounts = $derived(dayCounts(sessions))
  // Every ascent's media, newest upload first, so the fullscreen viewer can page
  // next/prev across the whole logbook from any thumbnail (recent sessions or a day sheet).
  const viewerFiles = $derived(ascents.data.flatMap((ascent) => ascent.files).sort((a, b) => b.createdAt - a.createdAt))
  const stats = $derived(deriveStats(ascents.data))

  // The headline counts sit outside the QueryState below. Summarised on the sends themselves, so a
  // logbook whose first rows are attempts does not claim 0 sends; offline it stays unknowable.
  const ascentsUnavailable = $derived(summaryOf(ascents.phase, stats.sends) == null)

  // The logbook sections above grow until it is whole, so what sits below them waits for that
  // rather than be pushed down by them.
  // A row's review line (design D10) draws with the rows, so the logbook waits for the refusals too.
  const logbookPlaced = $derived(
    refusalsAnswered() && ascents.phase.kind !== 'loading' && ascents.phase.kind !== 'arriving',
  )
  // The charts draw from rows answered or arriving; an offline fragment draws none.
  const chartShown = $derived(ascents.phase.kind === 'answered' || expectingMore(ascents.phase))
  const statusByRoute = $derived(ascentStatusByRoute(ascents.data))
  const projects = $derived(deriveProjects(ascents.data))
  const hardestGrade = $derived(gradeLabel(global.grades, global.gradingScale, stats.hardestGradeFk))

  // Grade histogram: all sends by default, narrowable to flashes.
  let flashOnly = $state(false)
  const histogramCounts = $derived(gradeCounts(ascents.data, flashOnly))

  // A tapped histogram bar (its routes) or calendar day (that day's ascents) opens
  // a bottom-sheet on mobile / centered dialog on desktop.
  let sheet = $state<
    null | { day: number; kind: 'day' } | { grade: { count: number; id: number; label: string }; kind: 'grade' }
  >(null)

  const selectedGradeId = $derived(sheet?.kind === 'grade' ? sheet.grade.id : null)
  // The calendar also selects empty days (caption only), so its selection is not the sheet's.
  // Reset per user: the page reuses this component across `/users/[id]`.
  let selectedDay = $derived.by((): null | number => {
    void userId
    return null
  })
  const routeGrade = $derived(new Map(ascents.data.map((ascent) => [ascent.routeFk, ascent.routeGradeFk])))
  const gradeRouteIds = $derived.by(() => {
    if (selectedGradeId == null) {
      return []
    }
    const ids: number[] = []
    for (const [routeFk, type] of statusByRoute) {
      const counted = flashOnly ? type === 'flash' : type !== 'attempt'
      if (counted && routeGrade.get(routeFk) === selectedGradeId) {
        ids.push(routeFk)
      }
    }
    return ids
  })
  const gradeRoutes = routesByIds(() => gradeRouteIds)

  const daySession = $derived.by(() => {
    if (sheet?.kind !== 'day') {
      return null
    }
    const day = sheet.day
    return sessions.find((session) => session.day === day) ?? null
  })

  const sheetTitle = $derived(
    sheet?.kind === 'grade' ? sheet.grade.label : sheet?.kind === 'day' ? dayAgo(sheet.day) : '',
  )
  const sheetSubtitle = $derived(
    sheet?.kind === 'grade'
      ? m.routes_routesCount({ count: sheet.grade.count })
      : daySession != null
        ? m.profile_climbsCount({ count: daySession.ascents.length })
        : undefined,
  )

  // Projects: classify from ascents, sort by the chosen key, hydrate route rows by id.
  let sortMode = $state<'date' | 'sessions'>('date')
  const sortProjects = (list: ProjectRoute[]): ProjectRoute[] =>
    [...list].sort(
      sortMode === 'sessions'
        ? (a, b) => b.sessions - a.sessions || b.lastSession - a.lastSession
        : (a, b) => b.lastSession - a.lastSession,
    )
  const openSorted = $derived(sortProjects(projects.open))
  const completedSorted = $derived(sortProjects(projects.completed))
  const openIds = $derived(openSorted.map((project) => project.routeFk))
  const completedIds = $derived(completedSorted.map((project) => project.routeFk))
  const openRoutes = routesByIds(() => openIds)
  const completedRoutes = routesByIds(() => completedIds)
  const projectByRoute = $derived(new Map([...openSorted, ...completedSorted].map((p) => [p.routeFk, p])))
  const projectCrumb = (route: { id: number }): string[] => {
    const project = projectByRoute.get(route.id)
    return project == null ? [] : [m.profile_sessionsCount({ count: project.sessions })]
  }

  // First ascents: resolve the user's FA rows, then list routes filtered by their ids.
  const fa = userFirstAscensionists(() => userId)
  const faIds = $derived(fa.data.map((row) => row.id))
  // A person's names read as a sentence, so they need the language's conjunction, and where the
  // comma goes differs per language: "Ann, Bo, and Cy" in English (serial comma) against
  // "Ann, Bo und Cy" in German (no comma before "und"). $derived so the formatter is built once per
  // locale, as in ContributionCalendar.
  const nameList = $derived(new Intl.ListFormat(getLocale(), { style: 'long', type: 'conjunction' }))
  const faName = $derived(nameList.format(fa.data.map((row) => row.name)))
  const faRoutes = routeList(() => ({ firstAscensionists: faIds, sort: 'firstAscentYear', sortOrder: 'desc' }), {
    enabled: () => faIds.length > 0,
  })

  const SESSION_STEP = 6
  let sessionLimit = $state(SESSION_STEP)
</script>

{#snippet gradeFilter()}
  <!-- A boolean filter: two buttons styled as a segmented toggle. -->
  <div class="bg-surface-200-800 inline-flex rounded-lg p-0.5 text-xs font-semibold">
    <button
      type="button"
      class={['rounded-md px-3 py-1', flashOnly ? 'text-surface-600-400' : 'bg-surface-50-950 shadow-sm']}
      aria-pressed={!flashOnly}
      onclick={() => ((flashOnly = false), (sheet = null))}
    >
      {m.profile_allSends()}
    </button>
    <button
      type="button"
      class={['rounded-md px-3 py-1', flashOnly ? 'bg-surface-50-950 shadow-sm' : 'text-surface-600-400']}
      aria-pressed={flashOnly}
      onclick={() => ((flashOnly = true), (sheet = null))}
    >
      {m.profile_flashes()}
    </button>
  </div>
{/snippet}

{#snippet sortToggle()}
  <!-- Sorting, not filtering: a labelled text toggle (leading sort glyph), visually
       distinct from the histogram's segmented filter pill above. -->
  <div class="text-surface-500 flex items-center gap-1.5 text-xs font-semibold">
    <Icon name="arrow-up-down" size={14} />
    <button
      type="button"
      class={sortMode === 'date' ? 'text-primary-500' : 'hover:text-surface-700-300'}
      aria-pressed={sortMode === 'date'}
      onclick={() => (sortMode = 'date')}
    >
      {m.profile_sortRecent()}
    </button>
    <span aria-hidden="true" class="text-surface-400-600">·</span>
    <button
      type="button"
      class={sortMode === 'sessions' ? 'text-primary-500' : 'hover:text-surface-700-300'}
      aria-pressed={sortMode === 'sessions'}
      onclick={() => (sortMode = 'sessions')}
    >
      {m.profile_sortSessions()}
    </button>
  </div>
{/snippet}

<!-- One row shape for both logbook lists (recent sessions and the day sheet), so their
     thumbnails keep feeding the single ?media lightbox host at the bottom. -->
{#snippet ascentRow(ascent: UserAscentDetail)}
  <AscentRow
    {ascent}
    crumbs={locationCrumb(ascent)}
    routeName={ascent.routeName}
    route={{ href: entityHref('routes', ascent.routeFk), name: ascent.routeName }}
  />
{/snippet}

<div class="container mx-auto max-w-3xl space-y-8 px-4 py-8 pb-24 md:pb-8">
  <ProfileHeader
    {username}
    {faName}
    {stats}
    {hardestGrade}
    {isSelf}
    {onBack}
    contributions={contributions.current}
    unavailable={ascentsUnavailable}
  />

  <!-- First run: every number above reads zero and every section below is missing, so the page
       needs one thing to do. Outside the QueryState on purpose - with no ascents it renders its
       `empty` branch, so anything nested in `ready` would never show on the one profile that
       needs this. Own profile only, and gone the moment anything is logged. -->
  {#if isSelf && ascents.phase.kind === 'answered' && ascents.phase.empty}
    <a
      class="border-primary-500/30 bg-primary-500/10 hover:bg-primary-500/15 flex items-center gap-3 rounded-2xl border p-3.5 transition-colors"
      href={resolve('/(app)/(shell)/(explore)/(map)/search')}
    >
      <span class="bg-primary-500/20 text-primary-700-300 flex size-9 flex-none items-center justify-center rounded-xl">
        <Icon name="trending-up" size={19} />
      </span>

      <span class="min-w-0 flex-1">
        <span class="block text-sm font-semibold">{m.profile_firstAscentNudge()}</span>
        <span class="text-surface-600-400 block text-xs text-pretty">{m.profile_firstAscentNudgeBody()}</span>
      </span>

      <Icon name="chevron-right" size={18} class="text-surface-500 flex-none" />
    </a>
  {/if}

  <QueryState forceState={refusalsAnswered() ? undefined : 'loading'} resource={ascents}>
    {#snippet ready()}
      <div class="space-y-8">
        <!-- Activity heatmap, drawn from the logbook on hand. -->
        {#if sessions.length > 0 && chartShown}
          <section class="space-y-2.5">
            <SectionHeading title={m.profile_activity()} />
            <ContributionCalendar
              bind:selected={selectedDay}
              counts={calendarCounts}
              onselect={(cell) => {
                if (cell == null) {
                  if (sheet?.kind === 'day') sheet = null
                } else if (cell.count > 0) {
                  sheet = { day: cell.day, kind: 'day' }
                }
              }}
            />
          </section>
        {/if}

        <!-- Grade histogram, with an all-sends / flash toggle. It draws from the sends on hand. -->
        {#if stats.sends > 0 && chartShown}
          <section class="space-y-2.5">
            <SectionHeading title={m.profile_gradePyramid()} action={gradeFilter} />
            <GradeHistogram
              countByGrade={histogramCounts}
              grades={global.grades}
              gradingScale={global.gradingScale}
              selectedId={selectedGradeId}
              onselect={(bar) => (sheet = bar == null ? null : { grade: bar, kind: 'grade' })}
              showCounts
            />
          </section>
        {/if}

        <!-- Recent sessions grouped by day -->
        {#if sessions.length > 0}
          <section class="space-y-3">
            <SectionHeading title={m.profile_recentSessions()} />
            {#each sessions.slice(0, sessionLimit) as session (session.day)}
              <div class="space-y-1.5">
                <h3 class="text-surface-500 text-xs font-semibold"><RelativeTime day at={session.day} /></h3>
                {#each session.ascents as ascent (ascent.id)}
                  {@render ascentRow(ascent)}
                {/each}
              </div>
            {/each}
            {#if sessions.length > sessionLimit}
              <button
                type="button"
                class="btn preset-tonal-surface w-full"
                onclick={() => (sessionLimit += SESSION_STEP)}
              >
                {m.common_showMore()}
              </button>
            {/if}
          </section>
        {/if}

        <!-- Open projects: a send logged later moves a route out, so these wait for the whole logbook. -->
        {#if ascents.phase.kind === 'answered' && projects.open.length > 0}
          <section class="space-y-2.5">
            <SectionHeading title={m.profile_openProjects()} action={sortToggle} />
            <ProfileRouteList
              resource={openRoutes}
              order={openIds}
              status={statusByRoute}
              crumbFor={projectCrumb}
              emptyText={m.profile_noProjects()}
            />
          </section>
        {/if}

        <!-- Completed projects -->
        {#if ascents.phase.kind === 'answered' && projects.completed.length > 0}
          <section class="space-y-2.5">
            <SectionHeading title={m.profile_completedProjects()} action={sortToggle} />
            <ProfileRouteList
              resource={completedRoutes}
              order={completedIds}
              status={statusByRoute}
              crumbFor={projectCrumb}
              emptyText={m.profile_noProjects()}
            />
          </section>
        {/if}
      </div>
    {/snippet}

    {#snippet empty()}
      <p class="text-surface-600-400 py-8 text-center text-sm">{m.profile_noAscents()}</p>
    {/snippet}
  </QueryState>

  <!-- First ascents (public) -->
  {#if logbookPlaced && faIds.length > 0}
    <section class="space-y-2.5">
      <SectionHeading title={m.profile_firstAscents()} />
      <ProfileRouteList
        resource={faRoutes}
        status={statusByRoute}
        crumbFor={locationCrumb}
        emptyText={m.profile_noFirstAscents()}
      />
    </section>
  {/if}

  {#if logbookPlaced}
    <ProfileFavorites {userId} {isSelf} status={statusByRoute} />
  {/if}

  <!-- Detail sheet: routes behind a tapped histogram bar, or a tapped day's ascents
       (with their media). Bottom-sheet on mobile, centered dialog on desktop. -->
  <Modal
    bind:open={
      () => sheet !== null,
      (value) => {
        if (value) return
        if (sheet?.kind === 'day') selectedDay = null
        sheet = null
      }
    }
    backdrop
    panel
    panelClass="fixed inset-0 z-50 flex items-center justify-center p-4"
    contentClass="w-full max-w-md max-h-[80dvh]"
    snapPoints={[0.6]}
    subtitle={sheetSubtitle}
    title={sheetTitle}
  >
    {#snippet trigger()}{/snippet}

    {#if sheet?.kind === 'grade'}
      <ProfileRouteList resource={gradeRoutes} status={statusByRoute} limit={50} emptyText={m.profile_noAscents()} />
    {:else if daySession != null}
      <div class="flex flex-col gap-1.5">
        {#each daySession.ascents as ascent (ascent.id)}
          {@render ascentRow(ascent)}
        {/each}
      </div>
    {/if}
  </Modal>

  <!-- The one fullscreen viewer host for every logbook thumbnail (sessions + day sheet);
       a tapped thumb sets ?media, this opens it. Ascent rows live outside any grid. -->
  <MediaLightbox items={viewerFiles} />
</div>
