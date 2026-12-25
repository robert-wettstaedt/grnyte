import { Icon, Text } from '@expo/ui/jetpack-compose'
import { clickable, testID, weight } from '@expo/ui/jetpack-compose/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'
import { FieldRow } from '../tapped/FieldRow.android'
import { PREVIEW_LINES, type PageFieldProps } from './page'
import { usePageField } from './usePageField'

/** As `PageField.tsx`, in the look of Material's filled field. */
export function PageField(props: PageFieldProps) {
  const { label, name, onOpen } = props
  const colors = useTheme()
  const { failed, note, text } = usePageField(props)
  return (
    <FieldRow
      below={text !== ''}
      failed={failed}
      label={label}
      modifiers={[clickable(onOpen), testID(name)]}
      name={name}
      note={note}
    >
      {text !== '' && (
        <Text
          color={colors.muted}
          maxLines={PREVIEW_LINES}
          modifiers={[weight(1)]}
          overflow="ellipsis"
          style={{ typography: 'bodyLarge' }}
        >
          {text}
        </Text>
      )}
      <Icon source={nativeIcon('chevron-right') as number} tint={colors.muted} />
    </FieldRow>
  )
}
