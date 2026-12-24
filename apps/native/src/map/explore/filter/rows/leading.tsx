import { Icon, Row, Text, type ListItemProps } from '@expo/ui'
import { foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { PixelRatio } from 'react-native'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { LARGE_TEXT } from '../../../../ui/a11y/textScale'

const muted = foregroundStyle({ style: 'secondary', type: 'hierarchical' })
const faint = foregroundStyle({ style: 'tertiary', type: 'hierarchical' })

/** What a `ListItem` needs to lead to a page of its own: what is chosen there, and an arrow. */
export const leading = (value: string, onPress: () => void): Partial<ListItemProps> => {
  const large = PixelRatio.getFontScale() > LARGE_TEXT
  const chosen = <Text modifiers={[muted]}>{value}</Text>
  return {
    onPress,
    supportingText: large ? chosen : undefined,
    trailing: (
      <Row alignment="center" spacing={8}>
        {!large && chosen}
        <Icon modifiers={[faint]} name={nativeIcon('chevron-right')} size={14} />
      </Row>
    ),
  }
}
