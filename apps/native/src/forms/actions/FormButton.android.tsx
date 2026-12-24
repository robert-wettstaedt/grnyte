import {
  Button,
  CircularProgressIndicator,
  FlowRow,
  Host,
  OutlinedButton,
  Text,
  TextButton,
} from '@expo/ui/jetpack-compose'
import { align, fillMaxWidth, semantics, size, testID as tag } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useTheme } from '../../theme/useTheme'
import { flags, type FormButtonProps } from './button'

/** Material's filled, outlined or text button, in a `Host` of its own. */
export function FormButton(props: FormButtonProps) {
  const { label, lead, onPress, testID } = props
  const { busy, off, outlined, quiet, wide } = flags(props)
  const colors = useTheme()
  const Kind = quiet ? TextButton : outlined ? OutlinedButton : Button
  const ink = quiet ? colors.tint : outlined ? colors.text : colors.onTint
  const button = (
    <Kind
      colors={quiet || outlined ? { contentColor: ink } : { containerColor: colors.tint, contentColor: ink }}
      enabled={!busy && !off}
      // A working button shows no text.
      modifiers={[tag(testID), semantics({ contentDescription: label }), ...(wide ? [fillMaxWidth()] : [])]}
      onClick={onPress}
    >
      {busy ? (
        <CircularProgressIndicator
          color={quiet || outlined ? colors.tint : ink}
          modifiers={[size(20, 20)]}
          strokeWidth={2}
        />
      ) : (
        <Text style={{ textAlign: 'center', typography: 'labelLarge' }}>{label}</Text>
      )}
    </Kind>
  )
  // A row takes the page's width too: only then does it wrap at large text.
  const full = wide || lead != null
  return (
    <Host
      matchContents={full ? { vertical: true } : true}
      seedColor={BRAND_COLORS.light.tint}
      style={full ? { width: '100%' } : { alignSelf: props.inline ? 'auto' : 'center' }}
    >
      {lead == null ? (
        button
      ) : (
        <FlowRow horizontalArrangement="center" modifiers={[fillMaxWidth()]} verticalArrangement="center">
          <Text color={colors.muted} modifiers={[align('centerVertically')]} style={{ typography: 'bodyMedium' }}>
            {lead}
          </Text>
          {button}
        </FlowRow>
      )}
    </Host>
  )
}
