import type { AlignType, TableRow } from 'mdast'
import { Text, View, type TextStyle, type ViewStyle } from 'react-native'
import type { Look } from '../look'
import { inline } from '../spans/inline'

interface Props {
  align: AlignType[]
  /** The width of each column. */
  columns: number[]
  index: number
  look: Look
  row: TableRow
}

// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the WideTable story
export function TableLine({ align, columns, index, look, row }: Props) {
  const { colors, text } = look
  const style: TextStyle = index === 0 ? { ...text, fontWeight: '600' } : text
  const border: ViewStyle = { borderBottomWidth: 1, borderColor: colors.border, borderRightWidth: 1 }
  const cells = row.children.slice(0, columns.length)
  // One view for all the cells a row leaves out: a short text can name a huge table.
  const rest = columns.slice(cells.length)
  return (
    <View style={{ backgroundColor: index % 2 ? undefined : colors.surface, flexDirection: 'row' }}>
      {cells.map((cell, column) => (
        <View key={column} style={[border, { paddingHorizontal: 12, paddingVertical: 6, width: columns[column] }]}>
          <Text selectable style={[style, { textAlign: align[column] ?? 'left' }]}>
            {inline(cell.children, look)}
          </Text>
        </View>
      ))}
      {rest.length === 0 ? null : <View style={[border, { width: rest.reduce((sum, width) => sum + width) }]} />}
    </View>
  )
}
