import { Icon, Row, Text, type ListItemProps } from '@expo/ui'
import { accessibilityHint, foregroundStyle } from '@expo/ui/swift-ui/modifiers'
import { PixelRatio } from 'react-native'
import { nativeIcon } from '../icons/nativeIcon'
import { m } from '../paraglide/messages'

const muted = foregroundStyle({ style: 'secondary', type: 'hierarchical' })
const faint = foregroundStyle({ style: 'tertiary', type: 'hierarchical' })

/** Apple's accessibility sizes, where a form puts the value below the name. */
const LARGE = 1.5

/** What a `ListItem` needs to open a page of the system settings: what is set there, and an arrow pointing out. */
const leaving = (onPress: () => void, value?: string): Partial<ListItemProps> => {
  const large = PixelRatio.getFontScale() > LARGE
  const set = value != null && <Text modifiers={[muted]}>{value}</Text>
  return {
    modifiers: [accessibilityHint(m.settings_opensSystem())],
    onPress,
    supportingText: large ? set : undefined,
    trailing: (
      <Row alignment="center" spacing={8}>
        {!large && set}
        <Icon modifiers={[faint]} name={nativeIcon('external-link')} size={14} />
      </Row>
    ),
  }
}

/** A hook, as on Android, where the row reads the palette. */
export const useLeaving = () => leaving
