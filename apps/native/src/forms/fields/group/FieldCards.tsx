import type { ReactNode } from 'react'
import { FieldGroup } from './FieldGroup'

interface Props {
  /** Each has its own card: one of them carries a choice between two versions, which belongs to that field alone. */
  apart: boolean
  /** Each field with what belongs to it, all with keys of their own. */
  fields: ReactNode[][]
  /** Whether the fields slide to a new place, as in `FieldGroup`. */
  moves: boolean
}

/** Related fields in one card, or each in its own. */
export const FieldCards = ({ apart, fields, moves }: Props) =>
  (apart ? fields : [fields.flat()]).map((parts, index) => (
    <FieldGroup key={index} moves={moves}>
      {parts}
    </FieldGroup>
  ))
