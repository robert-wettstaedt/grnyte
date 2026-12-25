import { HeaderHeightContext } from 'expo-router/react-navigation'
import { use, useRef, useState, useSyncExternalStore } from 'react'
import { Keyboard, ScrollView, Text, View, type HostInstance, type ScrollViewInstance } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../theme/useTheme'
import type { Body } from './actions/bar'
import { InSightContext } from './fields/text/lines/InSightContext.android'

const onKeyboard = (changed: () => void) => {
  const events = [Keyboard.addListener('keyboardDidShow', changed), Keyboard.addListener('keyboardDidHide', changed)]
  return () => events.forEach((event) => event.remove())
}

export function FormBody({ busy, children, footer, pinned, subtitle, title }: Body) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  // Not `useHeaderHeight`, which throws outside a navigator: the profile step stands outside any.
  const header = use(HeaderHeightContext)
  const [height, setHeight] = useState(0)
  const [room, setRoom] = useState(0)
  const page = useRef<ScrollViewInstance>(null)
  const scrolled = useRef(0)
  const showWhole = (field: HostInstance | null) => {
    const content = page.current?.getInnerViewRef()
    if (content == null) return
    page.current?.getNativeScrollRef()?.measure((_x, _y, _width, pageHeight) =>
      field?.measureLayout(content, (_fieldX, fieldTop, _fieldWidth, fieldHeight) => {
        const y = fieldTop + fieldHeight + 8 - pageHeight
        if (y > scrolled.current) page.current?.scrollTo({ animated: false, y })
      }),
    )
  }
  // Not `KeyboardAvoidingView`: it misses a keyboard that is already open when the page appears.
  const keyboardTop = useSyncExternalStore(onKeyboard, () => Keyboard.metrics()?.screenY)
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
          paddingBottom: (pinned == null ? insets.bottom : 0) + 24,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
          paddingTop: (header == null ? insets.top : 0) + 24,
        }}
        keyboardShouldPersistTaps="handled"
        onLayout={({ nativeEvent }) => setRoom(nativeEvent.layout.height)}
        onScroll={({ nativeEvent }) => (scrolled.current = nativeEvent.contentOffset.y)}
        ref={page}
      >
        {/* The web's form column: a tablet or a landscape phone keeps a readable width. */}
        <View
          // TalkBack opens a field without a touch.
          importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
          pointerEvents={busy ? 'none' : 'auto'}
          style={{ alignSelf: 'center', gap: 20, maxWidth: 640, width: '100%' }}
        >
          <View style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 24 }}>
              {title}
            </Text>
            {subtitle != null && <Text style={{ color: colors.muted, fontSize: 14, lineHeight: 20 }}>{subtitle}</Text>}
          </View>
          <InSightContext value={{ room, showWhole }}>{children}</InSightContext>
          {footer}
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
