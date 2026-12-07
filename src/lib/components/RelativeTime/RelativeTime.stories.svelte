<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import RelativeTime from './RelativeTime.svelte'

  const minute = 60_000
  const day = 86_400_000
  const today = new Date()
  const utcToday = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())

  const { Story } = defineMeta({
    args: { at: Date.now() - 5 * minute },
    component: RelativeTime,
    parameters: { layout: 'centered' },
    tags: ['autodocs'],
    title: 'Components/RelativeTime',
  })
</script>

<!-- Hover any of them for the exact moment. -->
<Story name="Just now" args={{ at: Date.now() - 20_000 }} />

<Story name="Minutes ago" />

<Story name="Hours ago" args={{ at: Date.now() - 3 * 60 * minute }} />

<Story name="Days ago" args={{ at: Date.now() - 3 * day }} />

<Story name="A week back is a date" args={{ at: Date.now() - 20 * day }} />

<Story name="Last year keeps the year" args={{ at: Date.now() - 400 * day }} />

<!-- A date-only value, such as an ascent's day: never finer than a day. -->
<Story name="Date-only yesterday" args={{ at: utcToday - day, day: true }} />
