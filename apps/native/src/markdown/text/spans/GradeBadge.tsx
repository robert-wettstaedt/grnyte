import { GradePill } from '../../../ui/pill/GradePill'
import type { Look } from '../look'
import { InText } from './InText'

/** A grade as the PWA's badge, a little lower, so that badges in two lines do not touch. */
export function GradeBadge({ gradeId, label, look }: { gradeId: number; label: string; look: Look }) {
  return (
    <InText look={look} words={label}>
      <GradePill gradeId={gradeId} label={label} />
    </InText>
  )
}
