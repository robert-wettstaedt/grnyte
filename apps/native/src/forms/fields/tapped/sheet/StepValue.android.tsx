import { Box, FilledTonalIconButton, Icon, Row } from '@expo/ui/jetpack-compose'
import { size, testID, weight, width } from '@expo/ui/jetpack-compose/modifiers'
import { ROUND_BUTTON } from '../../../../button/RoundButton'
import { nativeIcon } from '../../../../icons/nativeIcon'
import type { StepValueProps } from './sheet'
import { useStepRoom } from './useStepRoom'
import { useSteps } from './useSteps'

/** As `StepValue.tsx`. */
export function StepValue(props: StepValueProps) {
  const { children, down, name, spoken, up } = props
  const { atMax, atMin, press } = useSteps(props)
  const room = useStepRoom()
  const said = (action: string) => [action, spoken].filter(Boolean).join(', ')
  return (
    <Row modifiers={[width(room)]} verticalAlignment="center">
      <FilledTonalIconButton
        enabled={!atMin}
        modifiers={[size(ROUND_BUTTON, ROUND_BUTTON), testID(`${name}-down`)]}
        onClick={() => press(-1)}
      >
        <Icon contentDescription={said(down)} source={nativeIcon('minus') as number} />
      </FilledTonalIconButton>
      <Box contentAlignment="center" modifiers={[weight(1)]}>
        {children}
      </Box>
      <FilledTonalIconButton
        enabled={!atMax}
        modifiers={[size(ROUND_BUTTON, ROUND_BUTTON), testID(`${name}-up`)]}
        onClick={() => press(1)}
      >
        <Icon contentDescription={said(up)} source={nativeIcon('plus') as number} />
      </FilledTonalIconButton>
    </Row>
  )
}
