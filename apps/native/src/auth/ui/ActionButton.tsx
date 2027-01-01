import { Host } from '@expo/ui/swift-ui'
import type { FormButtonProps } from '../../forms/actions/button'
import { FormButton } from '../../forms/actions/FormButton'
import { useTheme } from '../../theme/useTheme'

export type ActionButtonProps = Pick<
  FormButtonProps,
  'busy' | 'disabled' | 'inline' | 'label' | 'neutral' | 'onPress' | 'outlined' | 'small' | 'testID'
>

/** A form's button on a page drawn in React Native: the welcome page and the push card. */
export function ActionButton(props: ActionButtonProps) {
  const colors = useTheme()
  return (
    // Without `ignoreSafeArea` the button moves down inside its host while it scrolls under a bar.
    <Host
      ignoreSafeArea="all"
      matchContents={props.inline ? true : { vertical: true }}
      seedColor={colors.tint}
      style={props.inline ? undefined : { alignSelf: 'stretch' }}
    >
      <FormButton {...props} />
    </Host>
  )
}
