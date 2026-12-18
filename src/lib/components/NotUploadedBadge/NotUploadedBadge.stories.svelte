<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import NotUploadedBadge from './NotUploadedBadge.svelte'

  const { Story } = defineMeta({
    component: NotUploadedBadge,
    tags: ['autodocs'],
    title: 'Components/NotUploadedBadge',
  })
</script>

<!-- Beside a name, as on a row. Below `sm` only the icon shows. -->
<Story name="Beside a name">
  {#snippet template(args)}
    <p class="flex items-center gap-2 p-4 text-sm">
      <span class="font-semibold">chalky</span>
      <NotUploadedBadge {...args} />
    </p>
  {/snippet}
</Story>
