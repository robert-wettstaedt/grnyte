<script lang="ts">
  import Banner from '$lib/components/shell/page/Banner.svelte'
  import type { RemoteFormIssue } from '@sveltejs/kit'
  import type { Snippet } from 'svelte'
  import { resolveIssueMessage } from '../../validation/issue'

  // Form-level issues only (an empty `path`); field-tied ones render inline via FormHint.
  interface Props {
    children?: Snippet
    form: { fields: { allIssues(): RemoteFormIssue[] | undefined } }
  }

  const { children, form }: Props = $props()

  const issues = $derived((form.fields.allIssues() ?? []).filter((issue) => issue.path.length === 0))
</script>

{#if issues.length > 0}
  <Banner tone="error">
    {#each issues as issue, i (i)}
      <p class={[children != null && 'font-bold']}>{resolveIssueMessage(issue.message)}</p>
    {/each}
    {@render children?.()}
  </Banner>
{/if}
