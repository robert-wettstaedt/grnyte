import { useState, type ReactElement } from 'react'
import { FlatList, StyleSheet, useWindowDimensions } from 'react-native'
import type { EmojiRow } from '../search'
import { CELL, EmojiCells } from './EmojiCells'
import { groupAt, restBelow, topsOf } from './places'

interface Props {
  /** What stands there without any rows. */
  empty: ReactElement | undefined
  /** The room below the last row. */
  end: number
  /** The group it starts at. */
  group: number
  onChoose: (emoji: string) => void
  /** The group one looks at, as it scrolls. */
  onGroup: (group: number) => void
  /** The room the last group needs below it to reach the top. */
  onRest: (rest: number) => void
  onTitle: (height: number) => void
  onWidth: (width: number) => void
  /** The emoji the reader holds. */
  own: string | undefined
  rows: EmojiRow[]
  /** Whether it stands in for a list that was drawn already, and so shows at once all that has room. */
  sent: boolean
  /** The height of a group's title. */
  title: number
  /** The width of a cell. */
  width: number
}

/** Rows of emoji, from a group on. */
export function EmojiList(props: Props) {
  const { empty, end, group, onChoose, onGroup, onRest, onTitle, onWidth, own, rows, sent, title, width } = props
  const { height } = useWindowDimensions()
  const tops = topsOf(rows, CELL, title)
  const row = Math.max(
    rows.findIndex(({ opens }) => opens === group),
    0,
  )
  // Kept, since the list scrolls back there with each other value, as when the text grows.
  const [from] = useState({ x: 0, y: tops[row] })
  return (
    <FlatList
      contentContainerStyle={{ paddingBottom: end, paddingHorizontal: EDGE }}
      // With the row below, or the list would be empty until it has scrolled there.
      contentOffset={from}
      data={rows}
      getItemLayout={(_, index) => ({
        index,
        length: tops[index + 1] - tops[index],
        offset: tops[index],
      })}
      // From a later row on it draws no more until it is scrolled, and the sheet may grow to the whole screen.
      initialNumToRender={sent || row > 0 ? Math.ceil(height / CELL) : 10}
      initialScrollIndex={row}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      keyExtractor={({ cells }) => cells[0]?.emoji ?? ''}
      ListEmptyComponent={empty}
      nestedScrollEnabled
      onLayout={({ nativeEvent: { layout } }) => {
        onWidth(layout.width)
        onRest(restBelow(rows, tops, layout.height))
      }}
      onScroll={({ nativeEvent }) => onGroup(groupAt(rows, tops, nativeEvent.contentOffset.y) ?? 0)}
      renderItem={({ item: { cells, opens } }) => (
        <EmojiCells cells={cells} onChoose={onChoose} onTitle={onTitle} opens={opens} own={own} width={width} />
      )}
      style={styles.list}
      // Seven cells a row: the usual 21 screens would be over a thousand.
      windowSize={3}
    />
  )
}

/** The room beside the emoji. */
export const EDGE = 12

const styles = StyleSheet.create({
  list: { flex: 1, marginTop: 8 },
})
