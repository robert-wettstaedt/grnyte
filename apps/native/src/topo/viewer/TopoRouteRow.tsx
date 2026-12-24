import { getGradeBand, getGradeColor, GRADE_TEXT_COLORS, UNGRADED_TEXT_COLOR } from '@grnyte/shared/theme/colors'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GradePill } from '../../ui/pill/GradePill'

type Props = {
  grade: string
  gradeFk: number | undefined
  /** Its line is the marked one. */
  marked: boolean
  name: string
  /** The number at the foot of its line. */
  number: number
  onLayout?: (row: { height: number; y: number }) => void
  onPress: () => void
  /** A line above it, from where the names start: every row but the first. */
  separated: boolean
}

/** A route drawn on the photo: its number as on its line, its name and its grade. A press marks the line. */
export function TopoRouteRow({ grade, gradeFk, marked, name, number, onLayout, onPress, separated }: Props) {
  const { fill, muted, selected } = useTheme()
  const band = getGradeBand(gradeFk)
  return (
    <Pressable
      accessibilityLabel={`${number}. ${name}, ${grade}`}
      accessibilityRole="button"
      accessibilityState={{ selected: marked }}
      android_ripple={{ color: fill }}
      onLayout={({ nativeEvent }) => onLayout?.(nativeEvent.layout)}
      onPress={onPress}
      style={({ pressed }) => [
        {
          alignItems: 'center',
          flexDirection: 'row',
          gap: 12,
          minHeight: 48,
          paddingHorizontal: 16,
          paddingVertical: 8,
        },
        marked && { backgroundColor: selected },
        // Android answers a press with its ripple.
        pressed && process.env.EXPO_OS !== 'android' && { backgroundColor: fill },
      ]}
      testID={`topoRoute-${number}`}
    >
      {separated && (
        // The sheet's ground is darker than a surface: the border colour is lost on it.
        <View
          style={{
            backgroundColor: muted,
            height: StyleSheet.hairlineWidth,
            left: 56,
            opacity: 0.5,
            position: 'absolute',
            right: 0,
            top: 0,
          }}
        />
      )}
      <View
        style={{
          alignItems: 'center',
          backgroundColor: getGradeColor(gradeFk),
          borderRadius: 14,
          height: 28,
          justifyContent: 'center',
          minWidth: 28,
          // Two digits fit the disc, so every name starts at one line.
          paddingHorizontal: 4,
        }}
      >
        <Text
          maxFontSizeMultiplier={1.3}
          style={{
            color: band == null ? UNGRADED_TEXT_COLOR : GRADE_TEXT_COLORS[band - 1],
            fontSize: 15,
            fontWeight: '700',
          }}
        >
          {number}
        </Text>
      </View>
      <ThemedText style={{ flex: 1, fontSize: 17, lineHeight: 22 }}>{name}</ThemedText>
      <GradePill gradeId={gradeFk} grows={1.5} label={grade} />
    </Pressable>
  )
}
