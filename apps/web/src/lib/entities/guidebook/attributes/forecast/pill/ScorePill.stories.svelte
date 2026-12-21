<script module lang="ts">
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import ScorePill from './ScorePill.svelte'

  const { Story } = defineMeta({
    args: { score: 3.4 },
    component: ScorePill,
    tags: ['autodocs'],
    title: 'Entities/Forecast/ScorePill',
  })

  /** The first and last score of each of CondiCaster's bands. */
  const BANDS = [
    [0, 0.9],
    [1, 1.9],
    [2, 2.9],
    [3, 3.7],
    [3.8, 4.2],
    [4.3, 4.7],
    [4.8, 5],
  ]
</script>

<Story name="Score" />

<Story name="Link" args={{ href: '/areas/1/forecast' }} />

<!-- Read it in both themes: the colours stay, the page around them changes. -->
<Story name="Every band" asChild>
  <div class="flex flex-col items-start gap-2">
    {#each BANDS as scores (scores[0])}
      <div class="flex gap-2">
        {#each scores as score (score)}
          <ScorePill {score} />
        {/each}
      </div>
    {/each}
  </div>
</Story>
