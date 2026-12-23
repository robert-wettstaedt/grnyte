import type { Table } from 'mdast'
import { toString } from 'mdast-util-to-string'
import { ScrollView, useWindowDimensions, View } from 'react-native'
import type { Look } from '../look'
import { TableLine } from './TableLine'

/** Scrolls sideways when wider than the text, as the PWA's. */
export function TableBlock({ look, node }: { look: Look; node: Table }) {
  const { fontScale, width: screen } = useWindowDimensions()
  // shortcut: a column's width is guessed from its longest cell, so rows line up without measuring; measure if a script
  // much wider than Latin shows up.
  const columns = node.children[0].children.map((_, column) => {
    const longest = node.children.reduce((most, row) => Math.max(most, toString(row.children[column]).length), 0)
    // Never wider than what is on screen at once, or each line of a cell is read by scrolling.
    return Math.min(Math.min(longest * 10 + 16, 240) * fontScale + 26, screen * 0.8)
  })
  return (
    <ScrollView horizontal>
      <View style={{ borderColor: look.colors.border, borderLeftWidth: 1, borderTopWidth: 1 }}>
        {node.children.map((row, index) => (
          <TableLine align={node.align ?? []} columns={columns} index={index} key={index} look={look} row={row} />
        ))}
      </View>
    </ScrollView>
  )
}
