<!-- "Report…" in a More sheet, or "Reported" once the caller has an open report on it. The caller
     shows it only where `canReport` holds. -->
<script lang="ts">
  import MenuRow from '$lib/components/controls/MenuRow.svelte'
  import type { RemovableKind } from '$lib/entities/moderation/moderation/model/dto'
  import { m } from '$lib/paraglide/messages'
  import { reportClaim } from '../model/dto'
  import { reportFormHref } from '../model/href'
  import { myOpenReport } from '../model/resources.svelte'

  interface Props {
    id: number | string
    kind: RemovableKind
    onclick?: () => void
    /** Not uploaded yet: a report waits for the server's copy. */
    waiting?: boolean
  }

  const { id, kind, onclick, waiting = false }: Props = $props()

  const reported = myOpenReport(
    () => kind,
    () => String(id),
  )
  const claim = $derived(reportClaim(reported.data != null, reported.phase))
</script>

<!-- Held in place, unsaid, until the caller's reports answer: "Report…" would claim none. -->
<div style:visibility={claim == null ? 'hidden' : undefined}>
  <MenuRow
    {waiting}
    href={reportFormHref(kind, id)}
    icon="flag"
    label={claim === 'reported' ? m.reports_reported() : m.reports_entry()}
    {onclick}
  />
</div>
