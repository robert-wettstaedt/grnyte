import { useState } from 'react'
import { ScrollView, Text, useWindowDimensions, View, type ViewStyle } from 'react-native'
import { m } from '../paraglide/messages'
import { useTheme } from '../theme/useTheme'
import { PressableRow } from '../ui/press/PressableRow'
import { Markdown } from './Markdown'

/** As the PWA's, at the normal text size. */
const COLLAPSED = 160

/** Says that the text goes on, by fading into what is behind it. */
const fade = (background: string): ViewStyle => ({
  // Android's colours come with their alpha: eight digits.
  backgroundImage: `linear-gradient(to bottom, ${background.slice(0, 7)}00, ${background})`,
  bottom: 0,
  height: '40%',
  left: 0,
  pointerEvents: 'none',
  position: 'absolute',
  right: 0,
})

interface Props {
  /** Called before the text's height changes, with how much it grows by (less than 0 as it closes). */
  before?: (by: number) => void
  /** The colour behind the text, which its cut end fades into. `null` where there is none, as on glass. The screen's
   *  background without it. */
  ground?: null | string
  /** Where a page that can leave and come back keeps whether the text is open. */
  kept?: { read: () => boolean; write: (open: boolean) => void }
  markdown: string
}

/** A description with everything past a few lines behind "Show more". Nothing for an empty one. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function CollapsibleMarkdown({ before, ground, kept, markdown }: Props) {
  const colors = useTheme()
  const limit = COLLAPSED * Math.max(useWindowDimensions().fontScale, 1)
  const [height, setHeight] = useState(0)
  // The text that is open, so another one starts collapsed.
  const [opened, setOpened] = useState(() => (kept?.read() ? markdown : undefined))
  if (markdown.trim() === '') return null
  const expanded = opened === markdown
  // An open one was long: its button is there before the height is, or the rows below would move.
  const long = height === 0 ? expanded : height > limit
  return (
    <View style={{ gap: 4 }}>
      <View>
        {/* A view with a largest height cuts one long paragraph to it, so its whole height is never known. */}
        <ScrollView
          onContentSizeChange={(_, whole) => setHeight(whole)}
          scrollEnabled={false}
          // iOS takes a tap on the status bar to the top only with one list that answers it.
          scrollsToTop={false}
          showsVerticalScrollIndicator={false}
          style={expanded ? undefined : { maxHeight: limit }}
        >
          <Markdown markdown={markdown} />
        </ScrollView>
        {long && !expanded && ground !== null ? <View style={fade(ground ?? colors.background)} /> : null}
      </View>
      {long ? (
        <PressableRow
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onPress={() => {
            before?.(expanded ? limit - height : height - limit)
            kept?.write(!expanded)
            setOpened(expanded ? undefined : markdown)
          }}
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
