import type { MarkdownReference } from '@grnyte/shared/markdown/remark-references'
import { referencesAsText } from '@grnyte/shared/markdown/remark-references'
import type { ReactNode } from 'react'
import { GradeChip } from '../../forms/fields/grade/GradeChip'
import type { Stars } from '../../forms/fields/tapped/rating/rating'
import { RatingStars } from '../../forms/fields/tapped/rating/RatingStars'
import { referenceLabels } from '../../markdown/names/labels'
import { gradeWords } from '../../route/gradeWords'
import { ratingWords } from '../../route/ratingWords'
import type { GradeOf } from '../../settings/useGradeOf'
import { ValueText } from './ValueText'

interface Value {
  /** What a screen reader says of it. */
  said: string
  shown: ReactNode
  wordless?: boolean
}

/** A field's value as its row shows it, in full. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; each value has a story
export function valueOf(
  field: string,
  value: unknown,
  { gradeOf, references }: { gradeOf: GradeOf; references: readonly MarkdownReference[] },
): Value {
  if (field === 'gradeFk') {
    const label = gradeOf(value as number)
    return {
      said: gradeWords(label) ?? '',
      shown: <GradeChip easier={false} gradeId={value as number} label={label ?? ''} />,
    }
  }
  if (field === 'rating')
    return { said: ratingWords(value as number), shown: <RatingStars value={value as Stars} />, wordless: true }
  const text = referencesAsText(String(value), references, referenceLabels)
  return { said: text, shown: <ValueText>{text}</ValueText> }
}
