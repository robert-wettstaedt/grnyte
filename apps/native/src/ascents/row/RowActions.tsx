import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { PressableButton } from '../../ui/press/PressableButton'
import type { AscentAction } from './actions'

const LOOK: Record<AscentAction, { icon: IconName; label: () => string }> = {
  delete: { icon: 'trash', label: m.common_delete },
  edit: { icon: 'edit', label: m.common_edit },
  report: { icon: 'flag', label: m.reports_entry },
}

type Props = { actions: AscentAction[]; onAction: (action: AscentAction) => void }

/** What the reader may do with an ascent, as buttons: a row has one or two, too few for a menu. */
export function RowActions({ actions, onAction }: Props) {
  const { error, fill, text } = useTheme()
  return (
    <View style={styles.actions}>
      {actions.map((action) => {
        const color = action === 'delete' ? error : text
        return (
          <PressableButton
            accessibilityLabel={LOOK[action].label()}
            accessibilityRole="button"
            // Android asks for 48: the button draws lower than that.
            hitSlop={{ bottom: 8, left: 4, right: 4, top: 8 }}
            key={action}
            onPress={() => onAction(action)}
            ripple={{ color }}
            style={[styles.button, { backgroundColor: fill }]}
            testID={`ascent-${action}`}
          >
            <Icon color={color} name={LOOK[action].icon} size={14} />
            <Text style={[styles.label, { color }]}>{LOOK[action].label()}</Text>
          </PressableButton>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', gap: 8, marginLeft: 'auto' },
  button: {
    alignItems: 'center',
    borderRadius: 16,
    flexDirection: 'row',
    gap: 5,
    minHeight: 32,
    paddingHorizontal: 12,
  },
  label: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
})
