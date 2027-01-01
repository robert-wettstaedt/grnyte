import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { groundOf } from '../../../ascents/types'
import { Icon } from '../../../icons/Icon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { PressableButton } from '../../../ui/press/PressableButton'
import { useRow } from '../check/rows.android'
import { useCheck } from '../check/useCheck'
import { useFieldLook } from '../text/fieldLook.android'
import { tileRows, type AscentTypeFieldProps } from './ascentTypes'

/** As `AscentTypeField.tsx`. Material's segmented button swaps the icon of the chosen one for a check mark. */
export function AscentTypeField(props: AscentTypeFieldProps) {
  const { name, onChange, optional, value, waiting } = props
  const label = m.ascents_form_typeLabel()
  const colors = useTheme()
  const row = useRow(name)
  const { failed, note } = useCheck({ ...props, label })
  const { box, faint } = useFieldLook(failed)
  const still = useReducedMotion()
  const rows = tileRows(useWindowDimensions().fontScale)
  return (
    <View accessibilityLabel={label} accessibilityRole="radiogroup" ref={row} style={[box, styles.field]}>
      {/* The group already says it. */}
      <Text importantForAccessibility="no" style={[styles.label, { color: failed ? colors.error : colors.text }]}>
        {label}
      </Text>
      {rows.map((row) => (
        <View key={row[0].type} style={styles.row}>
          {row.map(({ color, icon, label: word, type }) => {
            const chosen = type === value
            return (
              <Animated.View
                key={type}
                // The color here and not on the button, or each step of its transition would build the ripple anew.
                style={[
                  styles.clip,
                  {
                    // Its own color without any of it: "transparent" would blend through black.
                    backgroundColor: chosen ? groundOf(color) : `${color}00`,
                    borderColor: chosen ? color : faint,
                    transitionDuration: still ? 0 : 250,
                    transitionProperty: ['backgroundColor', 'borderColor'],
                  },
                ]}
              >
                <PressableButton
                  accessibilityLabel={word}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: chosen }}
                  disabled={waiting}
                  onPress={() => onChange(chosen && optional ? undefined : type)}
                  ripple={{ color }}
                  style={[styles.tile, rows.length === 4 && styles.wide]}
                  testID={`${name}-${type}`}
                >
                  <Icon {...icon} color={color} />
                  <Text
                    adjustsFontSizeToFit
                    minimumFontScale={0.8}
                    numberOfLines={1}
                    style={[rows.length === 1 ? styles.small : styles.word, { color: colors.text }]}
                  >
                    {word}
                  </Text>
                </PressableButton>
              </Animated.View>
            )
          })}
        </View>
      ))}
      {note != null && (
        <Text style={[styles.note, { color: failed ? colors.error : colors.muted }]} testID={`${name}-note`}>
          {note}
        </Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  clip: { borderRadius: 12, borderWidth: 1, flex: 1, overflow: 'hidden' },
  field: { gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  label: { fontSize: 16, lineHeight: 24 },
  note: { fontSize: 12, lineHeight: 16 },
  row: { flexDirection: 'row', gap: 6 },
  small: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  tile: {
    alignItems: 'center',
    flexGrow: 1,
    gap: 6,
    justifyContent: 'center',
    // 64 with the border around it.
    minHeight: 62,
    paddingHorizontal: 2,
    paddingVertical: 10,
  },
  wide: { flexDirection: 'row' },
  word: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
})
