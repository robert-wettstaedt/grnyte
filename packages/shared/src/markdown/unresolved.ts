import type { MarkdownReference, ReferenceType } from '#markdown/remark-references'

/** `arriving`: more rows may come. `unanswered`: none will, and what is missing may exist elsewhere. */
export type ReadAnswer = 'answered' | 'arriving' | 'unanswered'

/**
 * A placeholder for each requested id without a row: "not found" once the read has answered, else "unavailable".
 * Nothing while rows may still come, or a placeholder would flash mid-sentence before the name.
 */
export const unresolvedReferences = (
  type: ReferenceType,
  requested: number[],
  found: readonly { id: number }[],
  answer: ReadAnswer,
): MarkdownReference[] =>
  answer === 'arriving'
    ? []
    : requested
        .filter((id) => !found.some((ref) => ref.id === id))
        .map((id) => ({ id, missing: true, name: '', type, unavailable: answer === 'unanswered' }))
