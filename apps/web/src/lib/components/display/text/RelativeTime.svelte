<script lang="ts">
  import { browser } from '$app/environment'
  import { getLocale } from '$lib/paraglide/runtime'
  import { dayAgo, timeAgo } from '$lib/ui/i18n/ago.svelte'
  import { formatDate, formatDateTime } from '@grnyte/shared/i18n/relativeTime'
  import type { ClassValue } from 'svelte/elements'

  interface Props {
    /** Epoch millis: a moment, or with `day` a date-only value stored as UTC midnight. */
    at: number
    class?: ClassValue
    day?: boolean
  }

  const { at, class: className, day = false }: Props = $props()

  const iso = $derived(new Date(at).toISOString())
  // A moment's exact time is the reader's zone, which a server render (`/f/<id>`) cannot know.
  const exact = $derived(day ? formatDate(at, getLocale()) : browser ? formatDateTime(at, getLocale()) : undefined)
</script>

<time class={className} datetime={day ? iso.slice(0, 10) : iso} title={exact}>{day ? dayAgo(at) : timeAgo(at)}</time>
