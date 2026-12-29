import { Button, HStack, Image, Spacer } from '@expo/ui/swift-ui'
import {
  accessibilityIdentifier,
  accessibilityLabel,
  accessibilityValue,
  buttonBorderShape,
  buttonStyle,
  controlSize,
  disabled,
  dynamicTypeSize,
  font,
  frame,
} from '@expo/ui/swift-ui/modifiers'
import type { StepValueProps } from './sheet'
import { useStepRoom } from './useStepRoom'
import { useSteps } from './useSteps'

// A circle is as large as what it holds, and a minus is lower than a plus.
const SIGN = [font({ textStyle: 'title3', weight: 'semibold' }), frame({ height: 32, width: 32 })]

/** The value between minus and plus. The system's stepper is one piece, and takes nothing in its middle. */
export function StepValue(props: StepValueProps) {
  const { children, down, name, spoken, up } = props
  const { atMax, atMin, press } = useSteps(props)
  const room = useStepRoom()
  const look = [
    buttonStyle('bordered'),
    buttonBorderShape('circle'),
    controlSize('regular'),
    accessibilityValue(spoken),
  ]
  return (
    // In the largest text an empty grade would push minus and plus out of the sheet.
    <HStack modifiers={[dynamicTypeSize({ max: 'accessibility2' }), frame({ maxWidth: room })]} spacing={0}>
      <Button
        modifiers={[...look, accessibilityLabel(down), accessibilityIdentifier(`${name}-down`), disabled(atMin)]}
        onPress={() => press(-1)}
      >
        <Image modifiers={SIGN} systemName="minus" />
      </Button>
      <Spacer minLength={8} />
      {children}
      <Spacer minLength={8} />
      <Button
        modifiers={[...look, accessibilityLabel(up), accessibilityIdentifier(`${name}-up`), disabled(atMax)]}
        onPress={() => press(1)}
      >
        <Image modifiers={SIGN} systemName="plus" />
      </Button>
    </HStack>
  )
}
