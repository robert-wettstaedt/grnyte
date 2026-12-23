<script lang="ts">
  import { resolve } from '$app/paths'
  import Markdown from '$lib/components/display/text/Markdown/Markdown.svelte'
  import MarkdownEditor from '$lib/components/display/text/MarkdownEditor/MarkdownEditor.svelte'
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import type { FormStore } from '$lib/components/forms/core/store.svelte'
  import ConflictStrip from '$lib/components/forms/fields/conflict/ConflictStrip.svelte'
  import FieldWrapper from '$lib/components/forms/fields/wrapper/FieldWrapper.svelte'
  import FormHint from '$lib/components/forms/fields/wrapper/FormHint.svelte'
  import OptionalBadge from '$lib/components/forms/fields/wrapper/OptionalBadge.svelte'
  import { followConflict, type Conflicts } from '$lib/components/forms/seed/conflicts.svelte'
  import EditKeys from '$lib/components/forms/seed/EditKeys.svelte'
  import Disclosure from '$lib/components/overlay/Disclosure.svelte'
  import Breadcrumb, { CRUMB_LINK } from '$lib/components/shell/page/Breadcrumb.svelte'
  import { rowRef, uploaded } from '$lib/entities/device/deviceId.svelte'
  import type { ForecastHour } from '$lib/entities/guidebook/attributes/forecast/provider/schema'
  import GradePicker from '$lib/entities/guidebook/attributes/grade/scale/GradePicker.svelte'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import { blockBreadcrumbArea } from '$lib/entities/guidebook/block/model/breadcrumb'
  import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
  import MediaGrid from '$lib/entities/guidebook/file/media/gallery/MediaGrid.svelte'
  import MediaDropZone from '$lib/entities/guidebook/file/upload/dropzone/MediaDropZone.svelte'
  import type { MediaUpload } from '$lib/entities/guidebook/file/upload/upload-manager.svelte'
  import RouteGrade from '$lib/entities/guidebook/route/attributes/RouteGrade.svelte'
  import RouteRatingInput from '$lib/entities/guidebook/route/attributes/RouteRatingInput.svelte'
  import type { RouteDetail } from '$lib/entities/guidebook/route/model/dto'
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { isOnline } from '$lib/ui/connectivity/online.svelte'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { formatConditions, formatHumidity, temperatureField } from '$lib/ui/i18n/units.svelte'
  import { localIsoDay } from '@grnyte/shared/i18n/relativeTime'
  import { summaryOf } from '@grnyte/shared/sync/phase'
  import { getGradeBand } from '@grnyte/shared/theme/colors'
  import { slide } from 'svelte/transition'
  import type { AscentDetail, AscentFormInput } from '../model/dto'
  import { routeAscentList } from '../model/resources.svelte'
  import AscentType from '../type/AscentType.svelte'
  import AscentTypeInput from '../type/AscentTypeInput.svelte'
  import ConditionPicker from './ConditionPicker.svelte'

  // Shared body for the add/edit ascent forms. Field order follows the moment of
  // logging: the judgment cluster while it's fresh (type, grade, rating), then the
  // confirm-only date, low-priority conditions collapsed, free text, attachments.
  // The custom inputs keep their values in component state, which an effect writes into the store.
  const PERCENT: { max: number; min: number; toInput?: (stored: number) => number } = { max: 100, min: 0 }

  interface Props {
    /** When editing: the ascent (its id, media and other notes). Its values come seeded in the store. */
    ascent?: AscentDetail
    /** The route's block, framing the form (breadcrumb). */
    block: BlockDetail
    /** When editing: the fields a refusal said someone else changed meanwhile. */
    conflicts?: Conflicts
    form: FormStore<AscentFormInput, unknown>
    /** When adding: the hour that is running in the route's forecast. A new ascent dated today starts with it. */
    prefill?: Pick<ForecastHour, 'humidity' | 'temperature'>
    /** The route being climbed. */
    route: RouteDetail
    /** Media picked in the add form, uploading in the background while the user types.
     *  The page finalizes them against the ascent once it exists. Editing attaches
     *  media directly instead (the ascent already exists). */
    uploads?: MediaUpload[]
  }

  let { ascent, block, conflicts, form, prefill, route, uploads = $bindable([]) }: Props = $props()

  const global = getGlobalState()

  // Seeded once from the store on mount, deliberately: reading live data on every change would clobber the user's
  // edits. The page's seed (the ascent, or a reopened refusal laid on it) is in the store already: fields mount after it.
  // svelte-ignore state_referenced_locally
  const seeded = form.fields.value()
  const seededNumber = (value?: string) => (value == null || value === '' ? undefined : Number(value))
  let type = $state(seeded.type)
  let gradeFk = $state(seededNumber(seeded.gradeFk))
  let rating = $state(seededNumber(seeded.rating) ?? 0)

  // Local calendar date (what "today" means to the climber, not UTC). These two are compared for
  // equality against the date input's value and one of them is submitted, so they go through the
  // explicit helper rather than a locale's date pattern; see `localIsoDay`.
  const now = new Date()
  const today = localIsoDay(now)
  // Calendar arithmetic (day 0 rolls into the previous month), so DST-safe.
  const yesterday = localIsoDay(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1))
  // The stored value is a plain pg date (synced as UTC-midnight millis), so UTC getters.
  let date = $state(seeded.dateTime || today)

  /** Whole, as the column stores it; undefined where the picker would not take it, so the form can be saved. */
  const fitting = (value: null | number | undefined, { max, min, toInput = (stored: number) => stored } = PERCENT) => {
    // `|| 0`: rounding -0.4 gives a minus zero.
    const whole = value == null ? undefined : Math.round(value) || 0
    return whole != null && toInput(whole) >= min && toInput(whole) <= max ? whole : undefined
  }
  /** What a field still holds of the forecast. A value the member changed is theirs, also when it is the same again. */
  // svelte-ignore state_referenced_locally
  const filled = $state(
    date === today
      ? {
          humidity: seeded.humidity ? undefined : fitting(prefill?.humidity),
          temperature: seeded.temperature ? undefined : fitting(prefill?.temperature, temperatureField()),
        }
      : {},
  )
  let temperature = $state(seededNumber(seeded.temperature) ?? filled.temperature)
  let humidity = $state(seededNumber(seeded.humidity) ?? filled.humidity)
  $effect(() => {
    if (temperature !== filled.temperature) filled.temperature = undefined
    if (humidity !== filled.humidity) filled.humidity = undefined
  })
  $effect(() => {
    if (date === today) return
    if (filled.temperature != null) temperature = filled.temperature = undefined
    if (filled.humidity != null) humidity = filled.humidity = undefined
  })

  // Seeded once: an ascent that already carries conditions opens on them.
  // svelte-ignore state_referenced_locally
  let conditionsOpen = $state(temperature != null || humidity != null)

  // Component state, not inputs: each conflict reads and sets it here.
  const access = (value: () => unknown, set: (value: string) => void) => ({
    set: (next: unknown) => set(next == null ? '' : String(next)),
    value: () => (value() == null ? '' : String(value())),
  })
  const typeAccess = access(
    () => type,
    (next) => (type = next as AscentFormInput['type']),
  )
  const gradeAccess = access(
    () => gradeFk,
    (next) => (gradeFk = seededNumber(next)),
  )
  const ratingAccess = access(
    () => rating || '',
    (next) => (rating = seededNumber(next) ?? 0),
  )
  const dateAccess = access(
    () => date,
    (next) => (date = next),
  )
  const temperatureAccess = access(
    () => temperature,
    (next) => (temperature = seededNumber(next)),
  )
  const humidityAccess = access(
    () => humidity,
    (next) => (humidity = seededNumber(next)),
  )
  const typeConflict = followConflict(() => conflicts, 'type', typeAccess)
  const gradeConflict = followConflict(() => conflicts, 'gradeFk', gradeAccess)
  const ratingConflict = followConflict(() => conflicts, 'rating', ratingAccess)
  const dateConflict = followConflict(() => conflicts, 'dateTime', dateAccess)
  const temperatureConflict = followConflict(() => conflicts, 'temperature', temperatureAccess)
  const humidityConflict = followConflict(() => conflicts, 'humidity', humidityAccess)
  $effect(() => {
    if (temperatureConflict.view != null || humidityConflict.view != null) conditionsOpen = true
  })

  // The store sends what it holds, so everything not typed writes into it.
  $effect(() => {
    form.fields.routeId.set(rowRef(route))
    if (type != null) form.fields.type.set(type)
    form.fields.gradeFk.set(gradeFk == null ? '' : String(gradeFk))
    form.fields.rating.set(rating ? String(rating) : '')
    form.fields.dateTime.set(date)
    form.fields.temperature.set(temperature == null ? '' : String(temperature))
    form.fields.humidity.set(humidity == null ? '' : String(humidity))
  })

  const breadcrumbArea = $derived(blockBreadcrumbArea(block))
  /** The native date input is the segment holding the selection (vs Today/Yesterday). */
  const customDate = $derived(date !== today && date !== yesterday)

  const segment = (active: boolean) => [
    'rounded-lg px-2 py-2 text-center',
    active ? 'preset-filled-primary-500' : 'hover:bg-surface-200-800',
  ]

  // The climber's own earlier notes on this route: projecting beta worth rereading
  // (and often re-logging) on the next session. Rides the already-synced
  // listRouteAscents rows, so this is a client-side filter, not a new query.
  const routeAscents = routeAscentList(() => route.id)
  const previousNotes = $derived(
    routeAscents.data
      .filter((prev) => prev.createdBy === global.user?.id && prev.notes.trim() !== '' && prev.id !== ascent?.id)
      .sort((a, b) => (b.dateTime ?? 0) - (a.dateTime ?? 0)),
  )
  const previousCount = $derived(summaryOf(routeAscents.phase, previousNotes.length))

  // Reactive, so switching the unit setting mid-session re-renders the field in the other system.
  const tempField = $derived(temperatureField())

  const dateFormat = new Intl.DateTimeFormat(getLocale(), { dateStyle: 'medium' })

  // Append rather than replace, so an insert can never clobber typed text. The
  // MarkdownEditor re-seeds itself on external field changes.
  const insertNote = (notes: string) => {
    const current = String(form.fields.notes.value() ?? '').trim()
    form.fields.notes.set(current === '' ? notes : `${current}\n\n${notes}`)
  }
</script>

<div class="flex items-center gap-2 whitespace-nowrap">
  <Breadcrumb area={breadcrumbArea} userRegions={global.userRegions} />
  <span class="shrink-0 text-xs">·</span>
  <a
    class={[CRUMB_LINK, 'font-semibold']}
    href={resolve('/(app)/(shell)/(explore)/(map)/blocks/[id]', { id: String(block.id) })}
  >
    {block.name}
  </a>
</div>

<ConflictStrip {conflicts} />

<input {...form.fields.routeId.as('hidden')} />
<EditKeys id={form.fields.id} />

<!-- The route being logged, so the form never loses its subject. -->
<a
  class="border-surface-200-800 bg-surface-50-950 hover:bg-surface-100-900 flex items-center gap-3 rounded-2xl border px-3.5 py-3"
  href={resolve('/(app)/routes/[id]', { id: String(route.id) })}
>
  <RouteGrade
    band={getGradeBand(route.gradeFk)}
    grade={gradeLabel(global.grades, global.gradingScale, route.gradeFk)}
  />
  <span class="min-w-0 truncate text-sm font-semibold">{route.name}</span>
</a>

<FieldWrapper
  class="space-y-2.5"
  conflict={typeConflict.view}
  field={form.fields.type}
  id="ascent-type"
  label={m.ascents_form_typeLabel()}
  required
>
  <AscentTypeInput name="type" bind:value={type} />
</FieldWrapper>

<FieldWrapper
  class="space-y-2.5"
  conflict={gradeConflict.view}
  field={form.fields.gradeFk}
  hint={m.ascents_form_gradeHint()}
  id="ascent-grade"
  label={m.ascents_form_gradeLabel()}
>
  <GradePicker grades={global.grades} gradingScale={global.gradingScale} name="gradeFk" bind:value={gradeFk} />
</FieldWrapper>

<!-- fallow-ignore-next-line code-duplication -- the route form's grade and rating fields, over an ascent's keys and copy -->
<FieldWrapper
  class="space-y-2.5"
  conflict={ratingConflict.view}
  field={form.fields.rating}
  id="ascent-rating"
  label={m.ascents_form_ratingLabel()}
>
  <RouteRatingInput name="rating" bind:value={rating} />
</FieldWrapper>

<FieldWrapper
  class="space-y-2.5"
  conflict={dateConflict.view}
  field={form.fields.dateTime}
  id="ascent-date"
  label={m.ascents_form_dateLabel()}
  required
>
  {#snippet children(props)}
    <!-- One segmented control: the two everyday answers as segments, the native
         date input as the third so the long tail keeps the platform picker. The
         buttons flex, the input keeps its intrinsic width so the value never clips. -->
    <div class="border-surface-300-700 bg-surface-100-900 flex gap-1 rounded-xl border p-1 text-sm font-semibold">
      <button class={['flex-1', ...segment(date === today)]} onclick={() => (date = today)} type="button">
        {m.ascents_form_dateToday()}
      </button>
      <button class={['flex-1', ...segment(date === yesterday)]} onclick={() => (date = yesterday)} type="button">
        {m.ascents_form_dateYesterday()}
      </button>
      <!-- When inactive, bg-transparent kills the UA's field background so the input
           reads as a segment (app.html's color-scheme keeps the picker on the theme).
           When active it must stay off: it would also kill the preset's primary fill,
           leaving the preset's dark on-primary text on the dark surface. -->
      <input
        {...props}
        class={[
          ...segment(customDate),
          !customDate && 'bg-transparent',
          'flex-none appearance-none font-mono focus:outline-none',
        ]}
        max={today}
        name="dateTime"
        required
        type="date"
        bind:value={date}
      />
    </div>
  {/snippet}
</FieldWrapper>

<Disclosure panelClass="mt-3 space-y-3" summaryClass="flex w-full items-center gap-2" bind:open={conditionsOpen}>
  {#snippet summary(open)}
    <span class="text-surface-700-300 text-sm font-semibold">{m.ascents_form_conditionsLabel()}</span>
    <OptionalBadge />
    <span class="flex-1"></span>
    <!-- Only while collapsed. Open, the fields are right below and this would be a second copy of
         the same numbers, formatted from the stored Celsius: a Fahrenheit reader mid-edit would
         see "60 °F" in the field and "61 °F" here, because 60 °F stores as 16 °C. -->
    {#if !open && (temperature != null || humidity != null)}
      <span class="text-surface-600-400 font-mono text-xs font-bold">
        {formatConditions(temperature, humidity)}
      </span>
    {/if}
    <span class={['text-surface-500 transition-transform', open && 'rotate-90']}>
      <Icon name="chevron-right" size={14} />
    </span>
  {/snippet}

  <!-- Range, step and unit follow the reader's unit system; the column still stores Celsius. -->
  <ConditionPicker
    conflict={temperatureConflict.view}
    label={m.ascents_form_temperatureLabel()}
    {...tempField}
    bind:value={temperature}
  />

  <ConditionPicker
    conflict={humidityConflict.view}
    format={formatHumidity}
    label={m.ascents_form_humidityLabel()}
    max={PERCENT.max}
    min={PERCENT.min}
    step={5}
    unit="%"
    bind:value={humidity}
  />

  {#if filled.temperature != null || filled.humidity != null}
    <p class="text-surface-600-400 text-sm" transition:slide={{ duration: motion() }}>
      {m.ascents_form_forecastSource()}
    </p>
  {/if}

  <p class="text-surface-600-400 pt-1 text-sm">{m.ascents_form_conditionsHint()}</p>
</Disclosure>

<!-- Outside the disclosure: an error rendered into the panel would be unreachable while it is
     collapsed, so a submit could fail with no message anywhere. -->
<FormHint id="ascent-temperature" issues={form.fields.temperature.issues()} />
<FormHint id="ascent-humidity" issues={form.fields.humidity.issues()} />

<FieldWrapper
  class="space-y-2.5"
  conflict={conflicts?.view('notes', form.fields.notes)}
  field={form.fields.notes}
  hint={m.ascents_form_notesHint()}
  id="ascent-notes"
  label={m.ascents_form_notesLabel()}
>
  {#snippet children(props)}
    <MarkdownEditor
      {...form.fields.notes.as('text')}
      {...props}
      placeholder={m.editor_placeholder()}
      regionFk={route.regionFk}
    />

    {#if previousNotes.length > 0}
      <Disclosure
        panelClass="mt-2 space-y-2"
        summaryClass="text-surface-600-400 flex items-center gap-1.5 text-xs font-semibold"
      >
        {#snippet summary(open)}
          <span class={['transition-transform', open && 'rotate-90']}>
            <Icon name="chevron-right" size={13} />
          </span>
          {m.ascents_form_previousNotes()}{previousCount != null ? ` (${previousCount})` : ''}
        {/snippet}

        {#each previousNotes as prev (prev.id)}
          <div class="border-surface-200-800 bg-surface-50-950 space-y-2 rounded-xl border px-3.5 py-3">
            <div class="flex items-center gap-2">
              <AscentType status={prev.type} />
              {#if prev.dateTime != null}
                <span class="text-surface-600-400 text-xs font-semibold">{dateFormat.format(prev.dateTime)}</span>
              {/if}
              <span class="flex-1"></span>
              <button class="btn btn-sm preset-tonal-surface" onclick={() => insertNote(prev.notes)} type="button">
                {m.ascents_form_insertNote()}
              </button>
            </div>
            <div class="text-sm">
              <Markdown markdown={prev.notes} />
            </div>
          </div>
        {/each}
      </Disclosure>
    {/if}
  {/snippet}
</FieldWrapper>

<div class="space-y-2.5">
  <span class="text-surface-700-300 text-sm font-semibold">{m.routes_form_mediaLabel()}</span>
  {#if ascent == null}
    <!-- Media cannot wait in the device queue yet: offline, the ascent is queued without it. -->
    <MediaDropZone accept={['image', 'video']} disabled={!isOnline()} bind:uploads />
    <p class="text-surface-600-400 text-sm">{isOnline() ? m.ascents_form_mediaHint() : m.media_offline()}</p>
  {:else}
    <MediaGrid
      canEdit
      compact
      items={ascent.files}
      shareText={route.name}
      target={{ id: ascent.id, type: 'ascent' }}
      waiting={!uploaded(ascent)}
    />
    <!-- Offline, the edit's strip says it; before the ascent uploaded, the grid does. -->
    {#if isOnline() && uploaded(ascent)}
      <p class="text-surface-600-400 text-sm">{m.ascents_form_mediaHint()}</p>
    {/if}
  {/if}
</div>
