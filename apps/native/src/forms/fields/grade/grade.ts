import { scaleRungs, type Grade, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { m } from '../../../paraglide/messages'
import { middleOf } from '../number/numberText'
import type { SheetValueProps, StepValueProps } from '../tapped/sheet/sheet'

export type GradeChipProps = {
  /** The last change was to an easier grade: its name rolls down instead of up. */
  easier: boolean
  gradeId: number | undefined
  label: string
}

/** `value` is the id of the grade. */
export type GradeFieldProps = SheetValueProps<number> & {
  /** Easy to hard. */
  grades: Grade[]
  scale: GradingScale
  /** The id of the grade that the first press of minus or plus gives an empty field. The middle one without it. */
  start?: number
}

/** The menu's options, and where among them the value is: -1 until they are loaded. */
export function gradeMenu({ grades, scale, start, value }: GradeFieldProps) {
  const rungs = scaleRungs(grades, scale, value ?? start)
  const index = rungs.findIndex((rung) => rung.id === value)
  return {
    index,
    options: rungs.map((rung) => ({ label: rung.label, value: rung.id })),
    shown: rungs[index]?.label ?? '',
  }
}

/** Minus and plus over the grades. */
export function gradeSteps(props: GradeFieldProps): Omit<StepValueProps, 'children'> {
  const { index, options, shown } = gradeMenu(props)
  const range = { max: options.length - 1, min: 0 }
  const started = options.findIndex((option) => option.value === props.start)
  return {
    down: m.routes_form_gradeEasier(),
    first: started < 0 ? middleOf({ ...range, step: 1 }) : started,
    ...range,
    name: props.name,
    onChange: (rung) => props.onChange(options[rung]?.value),
    spoken: shown,
    up: m.routes_form_gradeHarder(),
    value: index < 0 ? undefined : index,
  }
}
