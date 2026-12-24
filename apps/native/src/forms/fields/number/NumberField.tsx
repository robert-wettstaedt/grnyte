import type { NumberFieldProps } from './number'
import { PlainNumber } from './PlainNumber'
import { StepNumber } from './StepNumber'

/** A number to type, with minus and plus where the form gives a step. */
export const NumberField = (props: NumberFieldProps) =>
  props.step == null ? <PlainNumber {...props} /> : <StepNumber {...props} />
