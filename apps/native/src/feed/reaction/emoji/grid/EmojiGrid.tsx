import { useState } from 'react'
import { Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useKeyboard } from '../../../../forms/useKeyboard'
import { SearchNotice } from '../../../../ui/notice/SearchNotice'
import { rowsOf, searchEmoji, type Emoji } from '../search'
import { CELL } from './EmojiCells'
import { EDGE, EmojiList } from './EmojiList'
import { GroupBar } from './GroupBar'
import { useGroup } from './useGroup'

interface Props {
  /** All of them. */
  emoji: Emoji[]
  onChoose: (emoji: string) => void
  /** The emoji the reader holds. */
  own: string | undefined
  /** What was searched for, or nothing. */
  query: string
}

/** Emoji in rows as wide as the list, each group under its title, and a bar that jumps between the groups. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function EmojiGrid({ emoji, onChoose, own, query }: Props) {
  const { bottom } = useSafeAreaInsets()
  const keyboard = useKeyboard()
  const [width, setWidth] = useState(0)
  const columns = Math.floor((width - 2 * EDGE) / CELL)
  // Filtered here and not by the parent, so that a letter typed there costs nothing before the search follows.
  const found = searchEmoji(emoji, query)
  // Measured, since it grows with the text.
  const [title, setTitle] = useState(34)
  // For a tall tablet: the last group is lower than the list there.
  const [rest, setRest] = useState(0)
  const { active, go, see, start } = useGroup(columns, query)
  // What a search finds is a short list from all groups.
  const jumps = query === ''
  // The sheet of Android keeps clear of the bar and the keyboard by itself.
  const inset = Platform.OS === 'ios' && !keyboard ? bottom : 0
  const bar = jumps && (
    <View style={{ paddingBottom: inset, paddingHorizontal: EDGE }}>
      <GroupBar active={active} onGo={go} />
    </View>
  )
  return (
    <>
      {/* As in the emoji picker of Android, whose half open sheet hides its lower end. */}
      {Platform.OS === 'android' && bar}
      <EmojiList
        empty={found.length === 0 ? <SearchNotice announce query={query} /> : undefined}
        end={jumps ? Math.max(rest, 16) : inset + 16}
        group={start.group}
        // A new list draws only its first rows, where the old one would draw all it holds again: a third of the time on a
        // Pixel. The note of nothing found stays, or it would fade in with each letter.
        key={found.length === 0 ? 'nothing' : `${start.jumps} ${columns} ${query}`}
        onChoose={onChoose}
        onGroup={see}
        onRest={setRest}
        onTitle={setTitle}
        onWidth={setWidth}
        own={own}
        rows={rowsOf(found, columns)}
        sent={jumps && start.jumps > 0}
        title={title}
        width={(width - 2 * EDGE) / columns}
      />
      {Platform.OS === 'ios' && bar}
    </>
  )
}
