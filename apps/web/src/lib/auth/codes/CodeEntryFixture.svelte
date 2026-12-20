<script lang="ts">
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import * as z from '$lib/components/forms/validation/zod'
  import type { ComponentProps } from 'svelte'
  import CodeEntry from './CodeEntry.svelte'

  type Props = Omit<ComponentProps<typeof CodeEntry>, 'field'> & { onformsubmit: () => void }

  const { onformsubmit, ...props }: Props = $props()
  const store = createFormStore(z.object({ code: z.string() }))
</script>

<form
  onsubmit={(event) => {
    event.preventDefault()
    onformsubmit()
  }}
>
  <CodeEntry {...props} field={store.fields.code} />
</form>
