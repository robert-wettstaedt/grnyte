import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { Icon } from '../../../icons/Icon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { m } from '../../../paraglide/messages'
import { GradeTag } from '../../../route/GradeTag'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { PressableButton } from '../../../ui/press/PressableButton'
import type { LineAction } from './lineActions'
import { LineMenu } from './LineMenu'

export interface LineRoute {
  grade: string
  gradeId: null | number | undefined
  name: string
}

type Props = {
  actions: LineAction[]
  onClose: () => void
  /** Nothing while no point is selected. */
  onDeletePoint: (() => void) | undefined
  route: LineRoute
}

/** Whose line it is, and its buttons. In large text they stand below the name. */
export function PanelHead({ actions, onClose, onDeletePoint, route }: Props) {
  const { error, muted, text } = useTheme()
  const still = useReducedMotion()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const off = onDeletePoint == null
  const fade = { transitionDuration: still ? 0 : 150, transitionProperty: 'opacity' } as const
  return (
    <View style={large ? styles.stacked : styles.row}>
      <View style={[styles.name, !large && styles.beside]}>
        <GradeTag gradeId={route.gradeId} label={route.grade} />
        <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} numberOfLines={large ? 2 : 1} style={styles.text}>
          {route.name}
        </ThemedText>
      </View>
      <View style={styles.buttons}>
        <PressableButton
          accessibilityLabel={m.topos_deletePoint()}
          accessibilityRole="button"
          accessibilityState={{ disabled: off }}
          atOnce
          disabled={off}
          onPress={onDeletePoint}
          round
          style={styles.button}
          testID="topoDeletePoint"
        >
          <Animated.View style={[{ opacity: off ? 0.5 : 0 }, fade]}>
            <Icon color={muted} name="trash" size={22} />
          </Animated.View>
          <Animated.View style={[styles.over, { opacity: off ? 0 : 1 }, fade]}>
            <Icon color={error} name="trash" size={22} />
          </Animated.View>
        </PressableButton>
        <LineMenu actions={actions} />
        <PressableButton
          accessibilityLabel={m.common_close()}
          accessibilityRole="button"
          atOnce
          onPress={onClose}
          round
          style={styles.button}
          testID="topoClosePanel"
        >
          <Icon color={text} name="chevron-down" size={24} />
        </PressableButton>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  beside: { flex: 1 },
  button: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  buttons: { alignSelf: 'flex-end', flexDirection: 'row' },
  name: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  over: { position: 'absolute' },
  row: { alignItems: 'center', flexDirection: 'row', gap: 4 },
  stacked: { paddingTop: 8 },
  text: { flexShrink: 1, fontSize: 16, fontWeight: '600' },
})
