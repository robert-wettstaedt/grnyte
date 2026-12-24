import { Stepper } from '@expo/ui/swift-ui'
import { accessibilityIdentifier, accessibilityValue, fixedSize, labelsHidden } from '@expo/ui/swift-ui/modifiers'
import { useLater } from '../../../loading/useLater'
import type { StepButtonsProps } from './number'
import { within } from './numberText'

/** The system's stepper at the end of a row. */
export function StepButtons({ label, max, min, name, onChange, spoken, step, value }: StepButtonsProps) {
  // It keeps a count of its own while it is held, and a late value would set that back under the finger.
  const held = useLater(value, 150)
  return (
    <Stepper
      label={label}
      max={max}
      min={min}
      modifiers={[labelsHidden(), fixedSize(), accessibilityValue(spoken), accessibilityIdentifier(`${name}-step`)]}
      onValueChange={onChange}
      step={step}
      // It reports a value outside its range as a change.
      value={within({ max, min }, held)}
    />
  )
}
