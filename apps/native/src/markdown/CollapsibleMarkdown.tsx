import { useState } from 'react'
import { Text, useWindowDimensions, View, type ViewStyle } from 'react-native'
import { m } from '../paraglide/messages'
import { useTheme } from '../theme/useTheme'
import { PressableRow } from '../ui/press/PressableRow'
import { Markdown } from './Markdown'

/** As the PWA's, at the normal text size. */
const COLLAPSED = 160

/** Says that the text goes on. shortcut: fades into the screen's background; take the surface as a prop on a card. */
const fade = (background: string): ViewStyle => ({
  backgroundImage: `linear-gradient(to bottom, ${background}00, ${background})`,
  bottom: 0,
  height: '40%',
  left: 0,
  pointerEvents: 'none',
  position: 'absolute',
  right: 0,
})

/** A description with everything past a few lines behind "Show more". Nothing for an empty one. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its two stories
export function CollapsibleMarkdown({ markdown }: { markdown: string }) {
  const colors = useTheme()
  const limit = COLLAPSED * Math.max(useWindowDimensions().fontScale, 1)
  const [height, setHeight] = useState(0)
  // The text that is open, so another one starts collapsed.
  const [opened, setOpened] = useState<string>()
  if (markdown.trim() === '') return null
  const long = height > limit
  const expanded = opened === markdown
  return (
    <View style={{ gap: 4 }}>
      <View style={expanded ? undefined : { maxHeight: limit, overflow: 'hidden' }}>
        <View onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)} style={{ flexShrink: 0 }}>
          <Markdown markdown={markdown} />
        </View>
        {long && !expanded ? <View style={fade(colors.background)} /> : null}
      </View>
      {long ? (
        <PressableRow
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => setOpened(expanded ? undefined : markdown)}
          style={{
            alignSelf: 'center',
            borderRadius: 24,
            justifyContent: 'center',
            minHeight: 48,
            paddingHorizontal: 16,
          }}
        >
          <Text style={{ color: colors.tint, fontSize: 14, fontWeight: '500' }}>
            {expanded ? m.common_showLess() : m.common_showMore()}
          </Text>
        </PressableRow>
      ) : null}
    </View>
  )
}
