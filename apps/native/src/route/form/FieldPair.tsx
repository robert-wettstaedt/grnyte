import type { ReactNode } from 'react'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'

interface Props {
  /** Each has its own card: one of them carries a choice between two versions, which belongs to that field alone. */
  apart: boolean
  /** The first field, and what belongs to it. */
  first: ReactNode[]
  /** Whether the fields slide to a new place, as in `FieldGroup`. */
  moves: boolean
  second: ReactNode[]
}

/** Two related fields in one card, or each in its own. */
export const FieldPair = ({ apart, first, moves, second }: Props) => (
  <>
    <FieldGroup moves={moves}>
      {first}
      {!apart && second}
    </FieldGroup>
    {apart && <FieldGroup moves={moves}>{second}</FieldGroup>}
  </>
)
