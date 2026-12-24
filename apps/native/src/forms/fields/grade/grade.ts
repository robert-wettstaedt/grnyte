import { scaleRungs, type Grade, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { m } from '../../../paraglide/messages'
import type { FieldProps } from '../check/fieldProps'

export type GradeChipProps = {
  /** The last change was to an easier grade: its name rolls down instead of up. */
  easier: boolean
  gradeId: number | undefined
  label: string
}

/** `value` is the id of the grade. */
export type GradeFieldProps = FieldProps<number | undefined> & {
  /** Easy to hard. */
  grades: Grade[]
  scale: GradingScale
}

/** What the menu calls no grade. No grade has this id. */
export const NONE = -1

/** The menu's options, the grades minus and plus go through, and where among them the value is: -1 until they are loaded. */
export function gradeMenu({ grades, optional, scale, value }: GradeFieldProps) {
  const rungs = scaleRungs(grades, scale, value)
  const index = rungs.findIndex((rung) => rung.id === value)
  const options = rungs.map((rung) => ({ label: rung.label, value: rung.id }))
  return {
    index,
    options: optional ? [{ label: m.routes_form_gradeNone(), value: NONE }, ...options] : options,
    rungs,
    shown: rungs[index]?.label ?? m.form_choose(),
  }
}
