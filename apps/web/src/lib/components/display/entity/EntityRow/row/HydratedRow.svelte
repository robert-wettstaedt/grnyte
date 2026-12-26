<!--
  One entity as a row: the row for its kind, or a tombstone once the thing it names is gone.

  Shared by the feed card and the notification inbox, both of which carry the entity nested on the
  row that names it (no pending state to draw). The branch lives here, not once per screen,
  because both still have to say what a missing thing WAS.
-->
<script lang="ts">
  import Icon from '$lib/components/display/visual/Icon/Icon.svelte'
  import type { EventEntity } from '$lib/entities/feed/event/model/entity'
  import { getGlobalState } from '$lib/ui/context/global.svelte'
  import { resolveMessage, type MessageKey } from '$lib/ui/i18n/message'
  import type { CardRow } from '@grnyte/shared/entities/feed/event/card/cardView'
  import type { EventObjectType } from '@grnyte/shared/entities/feed/event/object'
  import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
  import AreaRow from '../AreaRow.svelte'
  import BlockRow from '../BlockRow.svelte'
  import RouteRow from '../RouteRow.svelte'
  import UserRow from '../UserRow.svelte'

  interface Props {
    row: CardRow<EventEntity>
    /** Passed through to the row primitives. `option` is the flat, tighter row for nesting
     *  inside another card; `card` is the bordered list item. */
    variant?: 'card' | 'option'
  }

  const { row, variant = 'option' }: Props = $props()

  const global = getGlobalState()

  /** What a tombstone was, since the entity is no longer there to say so itself. */
  const ENTITY_LABEL: Record<EventObjectType, MessageKey> = {
    area: 'common_area',
    ascent: 'common_ascent',
    block: 'common_block',
    // Neutral: the row is a tombstone because the file is gone, so nothing is left to say
    // whether it was a photo or a video.
    file: 'common_media',
    route: 'common_route',
    user: 'common_person',
  }
</script>

{#if row.state === 'tombstone'}
  <div class="text-surface-600-400 flex items-center gap-2.5 px-1 py-2 text-sm">
    <span class="bg-surface-200-800/60 grid size-13 flex-none place-items-center rounded-xl">
      <Icon name="trash" size={20} />
    </span>

    <!-- Without a name the type stops being an eyebrow and becomes the whole content, so it is
         set as the line rather than as the caption over an empty one; the name line only renders
         when a name was actually stored. -->
    <span class="min-w-0">
      <span class={row.name == null ? 'block' : 'text-surface-500 block text-[11px] font-semibold'}>
        {resolveMessage(ENTITY_LABEL[row.ref.type])}
      </span>

      {#if row.name != null}
        <span class="block truncate italic">{row.name}</span>
      {/if}
    </span>
  </div>
{:else if row.entity != null}
  {@const entity = row.entity}
  {#if entity.row === 'route' && entity.route != null}
    <RouteRow
      crumbs={entity.crumbs}
      grade={gradeLabel(global.grades, global.gradingScale, entity.route.gradeFk)}
      href={entity.href}
      route={entity.route}
      status={entity.ascentType}
      {variant}
    />
  {:else if entity.row === 'area'}
    <AreaRow crumbs={entity.crumbs} description={entity.description} href={entity.href} name={entity.name} {variant} />
  {:else if entity.row === 'block'}
    <BlockRow
      crumbs={entity.crumbs}
      description={entity.description}
      href={entity.href}
      name={entity.name}
      topoImagePath={entity.topoImagePath}
      {variant}
    />
  {:else if entity.row === 'user'}
    <UserRow crumbs={entity.crumbs} href={entity.href} name={entity.name} {variant} />
  {/if}
{/if}
