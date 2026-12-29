import { SheetField } from '../tapped/sheet/SheetField'
import type { StepNumberProps } from './number'
import { NumberPicker } from './NumberPicker'
import { withUnit } from './numberText'

/** A number with its unit, set in a sheet. */
export const StepNumber = (props: StepNumberProps) => (
  <SheetField
    {...props}
    // The person's unit can arrive after the form has opened, and the typed text belongs to its unit.
    picker={(onPick) => <NumberPicker {...props} key={props.unit} onChange={onPick} />}
    spoken={withUnit(props)}
  />
)
