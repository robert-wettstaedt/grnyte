import { BasicTextField, Box, Row, Text, useNativeState } from '@expo/ui/jetpack-compose'
import { fillMaxWidth, IntrinsicSize, semantics, testID, width } from '@expo/ui/jetpack-compose/modifiers'
import { useTheme } from '../../../theme/useTheme'
import { StepValue } from '../tapped/sheet/StepValue.android'
import type { StepNumberProps } from './number'
import { startText, useNumber } from './useNumber'

const SIZE = 36

/** As `NumberPicker.tsx`. */
export function NumberPicker(props: StepNumberProps) {
  const { label, name, unit } = props
  const colors = useTheme()
  const text = useNativeState(startText(props))
  const { onFocusChange, onTextChange, steps } = useNumber(props, text)
  return (
    <StepValue {...steps}>
      <BasicTextField
        cursorColor={colors.tint}
        keyboardOptions={{ imeAction: 'done', keyboardType: 'number' }}
        modifiers={[fillMaxWidth(), semantics({ contentDescription: label }), testID(`${name}-number`)]}
        onFocusChanged={onFocusChange}
        onValueChange={onTextChange}
        singleLine
        textStyle={{ color: colors.text, fontSize: SIZE }}
        value={text}
      >
        {/* The unit stands in the field, so that a tap on it or beside it types too. */}
        <BasicTextField.DecorationBox>
          <Box contentAlignment="center" modifiers={[fillMaxWidth()]}>
            <Row horizontalArrangement={{ spacedBy: 8 }} verticalAlignment="center">
              {/* As wide as its text. A `textAlign` here hides a wide number. */}
              <Box modifiers={[width(IntrinsicSize.Min)]}>
                <BasicTextField.Placeholder>
                  <Text color={colors.muted} style={{ fontSize: SIZE }}>
                    –
                  </Text>
                </BasicTextField.Placeholder>
                <BasicTextField.InnerTextField />
              </Box>
              <Text color={colors.muted} style={{ typography: 'titleLarge' }}>
                {unit ?? ''}
              </Text>
            </Row>
          </Box>
        </BasicTextField.DecorationBox>
      </BasicTextField>
    </StepValue>
  )
}
