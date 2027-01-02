import { HeaderHeightContext } from 'expo-router/react-navigation'
import { use, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReducedMotion } from '../loading/reducedMotion'
import { useTheme } from '../theme/useTheme'
import { GROUP } from '../ui/group'
import { useLayoutMotion } from '../ui/motion/useLayoutMotion'
import type { Body } from './actions/bar'
import { RowsContext, useScrollToRow } from './fields/check/rows.android'
import { useFieldLook } from './fields/text/fieldLook.android'
import { useKeyboard } from './useKeyboard'

export function FormBody({ about, above, busy, children, footer, pinned, subtitle, target, title }: Body) {
  const { box } = useFieldLook(false)
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  const { fadeIn, spring } = useLayoutMotion()
  // Not `useHeaderHeight`, which throws outside a navigator: the profile step stands outside any.
  const header = use(HeaderHeightContext)
  const [height, setHeight] = useState(0)
  const keyboardTop = useKeyboard()?.screenY
  const still = useReducedMotion()
  const padding = {
    bottom: (pinned == null ? insets.bottom : 0) + 24,
    top: (header == null ? insets.top : 0) + 24,
  }
  const { rows, scroll } = useScrollToRow(target, !still, padding)
  return (
    // The app draws edge to edge, so the window does not shrink for the keyboard.
    <View
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
      style={{
        backgroundColor: colors.background,
        flex: 1,
        paddingBottom: keyboardTop == null ? 0 : Math.max((header ?? 0) + height - keyboardTop, 0),
      }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingBottom: padding.bottom,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
          paddingTop: padding.top,
        }}
        keyboardShouldPersistTaps="handled"
        ref={scroll}
      >
        {/* The web's form column: a tablet or a landscape phone keeps a readable width. */}
        <View
          // TalkBack opens a field without a touch.
          importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
          pointerEvents={busy ? 'none' : 'auto'}
          style={{ alignSelf: 'center', gap: 20, maxWidth: 640, width: '100%' }}
        >
          <LayoutAnimationConfig skipEntering>
            {(title ?? subtitle) != null && (
              <View style={{ gap: 6 }}>
                {title != null && (
                  <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 24 }}>
                    {title}
                  </Text>
                )}
                {subtitle != null && (
                  <Animated.View entering={fadeIn} key={subtitle}>
                    <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>{subtitle}</Text>
                  </Animated.View>
                )}
              </View>
            )}
            {/* The form has the margin already. */}
            {above != null && <View style={{ marginHorizontal: -GROUP.margin }}>{above}</View>}
            {about != null && (
              // Slides down when the line arrives above it, as the fields do. Not in a form that opens (`FieldGroup`).
              <Animated.View
                layout={subtitle == null ? undefined : spring}
                style={[box, { paddingHorizontal: 16, paddingVertical: 12 }]}
              >
                {about}
              </Animated.View>
            )}
            <RowsContext value={rows}>{children}</RowsContext>
            {footer}
          </LayoutAnimationConfig>
        </View>
      </ScrollView>
      {pinned != null && (
        <View
          pointerEvents={busy ? 'none' : 'auto'}
          style={{
            alignSelf: 'center',
            // As wide as the fields, whose 640 stand inside the page's padding.
            maxWidth: 640 + insets.left + insets.right + 32,
            paddingBottom: Math.max(insets.bottom, 12),
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
            paddingTop: 8,
            width: '100%',
          }}
        >
          {pinned}
        </View>
      )}
    </View>
  )
}
