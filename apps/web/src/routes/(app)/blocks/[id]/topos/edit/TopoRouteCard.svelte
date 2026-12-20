<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import FieldConflict from '$lib/components/forms/fields/conflict/FieldConflict.svelte'
  import { conflictInset, type ConflictView } from '$lib/components/forms/seed/conflicts.svelte'
  import KbdTooltip from '$lib/components/overlay/KbdTooltip.svelte'
  import { getGradeBand } from '$lib/entities/guidebook/attributes/grade/scale/color'
  import { gradeLabel } from '$lib/entities/guidebook/attributes/grade/scale/label'
  import RouteGrade from '$lib/entities/guidebook/route/attributes/RouteGrade.svelte'
  import type { RouteListItem } from '$lib/entities/guidebook/route/model/dto'
  import type { TopoEditor } from '$lib/entities/guidebook/topo/editor/editor.svelte'
  import { m } from '$lib/paraglide/messages.js'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { fly, slide } from 'svelte/transition'

  interface Props {
    /** Whether the current user may delete the route entity (region permission). */
    canDelete: boolean
    /** Whether the current user may edit the route entity. A different gate than `canDelete`. */
    canEdit: boolean
    /** Someone else redrew this route's line meanwhile. */
    conflict?: ConflictView
    editor: TopoEditor
    onDeleteRoute: () => void
    onEditRoute: () => void
    /** The currently selected route (the line being edited). */
    route: Pick<RouteListItem, 'gradeFk' | 'id' | 'name'>
  }

  const { canDelete, canEdit, conflict, editor, onDeleteRoute, onEditRoute, route }: Props = $props()
  const global = getGlobalState()

  const duration = $derived(motion(150))

  let cardMinimized = $state(false)

  const startCount = $derived(editor.currentLine?.points.filter((point) => point.type === 'start').length ?? 0)
  const middleCount = $derived(editor.currentLine?.points.filter((point) => point.type === 'middle').length ?? 0)
  const hasTop = $derived(editor.currentLine?.points.some((point) => point.type === 'top') ?? false)

  const selectedPoint = $derived(editor.selectedPoint)

  function togglePointType(mode: 'middle' | 'start' | 'top') {
    editor.pointType = editor.pointType === mode ? undefined : mode
    editor.selectedPointId = undefined
  }
</script>

{#snippet lineLabel()}
  <span class="text-surface-700-300 text-sm font-semibold">{m.topos_line()}</span>
{/snippet}

<!-- Selected-route editing card: overlays the photo strip and slides up like a sheet. -->
<div
  class="p-safe-3 no-page-zoom pointer-events-none absolute inset-x-0 bottom-0 z-40"
  transition:fly={{ duration: motion(220), y: 24 }}
>
  <div class="preset-filled-surface-50-950 pointer-events-auto mx-auto w-full max-w-md rounded-2xl p-3 shadow-2xl">
    <div class="flex items-center gap-2">
      <div class="flex min-w-0 flex-1 items-center gap-2">
        <RouteGrade
          grade={gradeLabel(global.grades, global.gradingScale, route.gradeFk)}
          band={getGradeBand(route.gradeFk)}
        />
        <span class="truncate text-sm font-bold">{route.name}</span>
      </div>
      <KbdTooltip label={cardMinimized ? m.common_showMore() : m.common_showLess()}>
        {#snippet trigger(attributes)}
          <button
            {...attributes}
            class="btn-icon preset-filled-surface-200-800"
            aria-label={cardMinimized ? m.common_showMore() : m.common_showLess()}
            onclick={() => (cardMinimized = !cardMinimized)}
          >
            <Icon name="chevron-down" class={cardMinimized ? 'rotate-180' : ''} />
          </button>
        {/snippet}
      </KbdTooltip>
      <button class="btn preset-filled-primary-500" onclick={() => editor.selectRoute(undefined)}>
        {m.topos_done()}
      </button>
    </div>

    {#if conflict}
      <div class={['mt-3', conflictInset]} transition:slide={{ duration }}>
        <FieldConflict label={lineLabel} view={conflict} />
      </div>
    {/if}

    {#if !cardMinimized}
      <div class="mt-3 space-y-3" transition:slide={{ duration: motion(200) }}>
        <!-- Every button that is not filled carries a border: the tonal preset is nearly
             invisible on this card, so without one they read as bare text, not as pressable. -->
        <div class="flex gap-2">
          <button
            class={[
              'btn grow',
              editor.pointType === 'start' || selectedPoint?.type === 'start'
                ? 'preset-filled-primary-500 border border-transparent'
                : 'preset-tonal-surface border-surface-300-700 border',
            ]}
            disabled={startCount >= 2}
            onclick={() => togglePointType('start')}
          >
            {m.topos_start()}
            <span class="text-xs font-bold tabular-nums opacity-70">{startCount}/2</span>
          </button>

          <button
            class={[
              'btn grow',
              editor.pointType === 'middle' || selectedPoint?.type === 'middle'
                ? 'preset-filled-primary-500 border border-transparent'
                : 'preset-tonal-surface border-surface-300-700 border',
            ]}
            onclick={() => togglePointType('middle')}
          >
            {m.topos_middle()}
            <span class="text-xs font-bold tabular-nums opacity-70">{middleCount}</span>
          </button>

          <button
            class={[
              'btn grow',
              editor.pointType === 'top' || selectedPoint?.type === 'top'
                ? 'preset-filled-primary-500 border border-transparent'
                : 'preset-tonal-surface border-surface-300-700 border',
            ]}
            disabled={hasTop}
            onclick={() => togglePointType('top')}
          >
            {m.topos_top()}
            <span class="text-xs font-bold tabular-nums opacity-70">{hasTop ? 1 : 0}</span>
          </button>

          <!-- Slid in on the x axis rather than held as an `invisible` slot: an empty gap reads as
               a broken row, and an unanimated mount reads as a jump. `slide` animates the width, so
               the three buttons above give way to it. An X, not a trash: this dismisses one
               selected point, while the trash two rows down destroys the route record, and the two
               are on screen together. -->
          {#if selectedPoint != null}
            <div transition:slide={{ axis: 'x', duration }}>
              <KbdTooltip label={m.topos_deletePoint()}>
                {#snippet trigger(attributes)}
                  <button
                    {...attributes}
                    class="btn-icon preset-tonal-error"
                    aria-label={m.topos_deletePoint()}
                    onclick={() => editor.deletePoint(selectedPoint.id)}
                  >
                    <Icon name="close" size={16} />
                  </button>
                {/snippet}
              </KbdTooltip>
            </div>
          {/if}
        </div>

        <div class="flex gap-2">
          <button
            class={[
              'btn grow',
              editor.currentLine?.topType === 'top'
                ? 'preset-filled-surface-950-50 border border-transparent'
                : 'border-surface-300-700 border',
            ]}
            onclick={() => editor.setTopType('top')}
          >
            {m.topos_topFinish()}
          </button>
          <button
            class={[
              'btn grow',
              editor.currentLine?.topType === 'topout'
                ? 'preset-filled-surface-950-50 border border-transparent'
                : 'border-surface-300-700 border',
            ]}
            onclick={() => editor.setTopType('topout')}
          >
            {m.topos_topout()}
          </button>
        </div>

        <!-- One row, not three: the card floats over the photo, and every row it grows is topo the
             reader cannot see. Both line-scoped actions keep their labels; only deleting the route
             entity goes icon-only, so the one bare trash in this row cannot be confused with the
             point-scoped one above it. -->
        <div class="flex gap-2">
          {#if canEdit}
            <button class="btn preset-tonal-surface border-surface-300-700 grow border" onclick={onEditRoute}>
              <Icon name="edit" size={16} />
              {m.topos_editRouteShort()}
            </button>
          {/if}

          <button class="btn preset-tonal-error grow" onclick={() => editor.removeLine(route.id)}>
            {m.topos_removeLine()}
          </button>

          {#if canDelete}
            <KbdTooltip label={m.topos_deleteRoute()}>
              {#snippet trigger(attributes)}
                <button
                  {...attributes}
                  class="btn-icon preset-tonal-error"
                  aria-label={m.topos_deleteRoute()}
                  onclick={onDeleteRoute}
                >
                  <Icon name="trash" size={16} />
                </button>
              {/snippet}
            </KbdTooltip>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>
