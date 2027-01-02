import { Host } from '@expo/ui/swift-ui'
import { dynamicTypeSize } from '@expo/ui/swift-ui/modifiers'
import type { FormButtonProps } from '../../forms/actions/button'
import { FormButton } from '../../forms/actions/FormButton'
import { useTheme } from '../../theme/useTheme'

export type ActionButtonProps = Pick<
  FormButtonProps,
  'busy' | 'disabled' | 'inline' | 'label' | 'neutral' | 'onPress' | 'outlined' | 'said' | 'small' | 'testID'
> & {
  /** Over a page it must not cover: its text grows to about twice its size and no further, as far as Android's goes. */
  capped?: boolean
}

/** A form's button on a page drawn in React Native: the welcome page and the push card. */
export function ActionButton({ capped, ...props }: ActionButtonProps) {
  const colors = useTheme()
  return (
    // Without `ignoreSafeArea` the button moves down inside its host while it scrolls under a bar.
    <Host
      ignoreSafeArea="all"
      matchContents={props.inline ? true : { vertical: true }}
      modifiers={capped ? [dynamicTypeSize({ max: 'accessibility2' })] : undefined}
      seedColor={colors.tint}
      style={props.inline ? undefined : { alignSelf: 'stretch' }}
    >
      <FormButton {...props} />
    </Host>
  )
}
