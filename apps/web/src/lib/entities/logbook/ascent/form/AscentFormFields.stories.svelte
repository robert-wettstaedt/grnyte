<script module lang="ts">
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import type { BlockDetail } from '$lib/entities/guidebook/block/model/dto'
  import type { RouteDetail } from '$lib/entities/guidebook/route/model/dto'
  import { ascentActionSchema } from '@grnyte/shared/entities/logbook/ascent/schema'
  import { defineMeta } from '@storybook/addon-svelte-csf'
  import type { ComponentProps } from 'svelte'
  import AscentFormFields from './AscentFormFields.svelte'

  const { Story } = defineMeta({
    args: {
      block: { areas: [], id: 3, name: 'Test Boulder', regionFk: 3 } as unknown as BlockDetail,
      form: createFormStore(ascentActionSchema) as never,
      route: { blockFk: 3, gradeFk: 10, id: 4, name: 'Test Traverse', regionFk: 3 } as unknown as RouteDetail,
    },
    component: AscentFormFields,
    parameters: { width: 343 },
    title: 'Entities/Ascent/AscentFormFields',
  })
</script>

{#snippet template(args: Partial<ComponentProps<typeof AscentFormFields>>)}
  <div class="flex flex-col gap-7">
    <!-- A store of its own for each story: the fields write what they show into it. -->
    <AscentFormFields
      {...args as ComponentProps<typeof AscentFormFields>}
      form={createFormStore(ascentActionSchema) as never}
    />
  </div>
{/snippet}

<Story name="Empty" {template} />
<Story name="Started from the forecast" args={{ prefill: { humidity: 62, temperature: 8.4 } }} {template} />
