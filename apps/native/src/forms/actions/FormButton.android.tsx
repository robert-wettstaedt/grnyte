import {
  Box,
  Button,
  CircularProgressIndicator,
  FilledIconButton,
  FlowRow,
  Host,
  Icon,
  OutlinedButton,
  Text,
  TextButton,
  useMaterialColors,
} from '@expo/ui/jetpack-compose'
import {
  align,
  alpha,
  defaultMinSize,
  fillMaxWidth,
  semantics,
  size,
  testID as tag,
  width,
} from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { nativeIcon } from '../../icons/nativeIcon'
import { useTheme } from '../../theme/useTheme'
import { flags, type FormButtonProps } from './button'

/** Material's filled, outlined or text button, in a `Host` of its own. */
export function FormButton(props: FormButtonProps) {
  const { icon, label, lead, onPress, testID } = props
  const { busy, off, outlined, quiet, wide } = flags(props)
  const colors = useTheme()
  const { onError } = useMaterialColors({ seedColor: BRAND_COLORS.light.tint })
  const Kind = icon ? FilledIconButton : quiet ? TextButton : outlined ? OutlinedButton : Button
  const ink = quiet ? colors.tint : outlined ? colors.text : props.destructive ? onError : colors.onTint
  const button = (
    <Kind
      colors={
        quiet || outlined
          ? { containerColor: props.neutral ? colors.background : undefined, contentColor: ink }
          : { containerColor: props.destructive ? colors.error : colors.tint, contentColor: ink }
      }
      contentPadding={props.small ? { bottom: 6, end: 12, start: 12, top: 6 } : undefined}
      enabled={!busy && !off}
      // A working button shows no text.
      modifiers={[
        tag(testID),
        semantics({ contentDescription: props.said ?? label }),
        ...(wide ? [fillMaxWidth()] : []),
        // Material's small, wide icon button: 40 high.
        ...(icon ? [width(52)] : []),
        // Material keeps the touch area at 48 around it.
        ...(props.small ? [defaultMinSize({ minHeight: 32 })] : []),
      ]}
      onClick={onPress}
    >
      <Box contentAlignment="center">
        {/* Stays below the spinner, so that the button keeps its size. */}
        {icon ? (
          <Icon modifiers={busy ? [alpha(0)] : []} size={24} source={nativeIcon(icon) as number} tint={ink} />
        ) : (
          <Text modifiers={busy ? [alpha(0)] : []} style={{ textAlign: 'center', typography: 'labelLarge' }}>
            {label}
          </Text>
        )}
        {busy && (
          <CircularProgressIndicator
            // The button is disabled meanwhile, and its fill grey.
            color={props.destructive ? colors.error : colors.tint}
            modifiers={[size(20, 20)]}
            strokeWidth={2}
          />
        )}
      </Box>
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
