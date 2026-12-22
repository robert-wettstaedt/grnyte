import { useWindowDimensions, View } from 'react-native'
import { Row, rowHeight, type RowLead } from './Row'
import { rowCount } from './rowCount'

type Props = {
  /** The list's count when something on screen already told it. */
  count?: number
  /** What leads each row: a person's avatar, a thumbnail, or nothing. */
  lead?: RowLead
  /** A name alone, or a name over a detail line. */
  lines?: 1 | 2
}

/** Rows in place of a list that is loading. */
export function RowPlaceholders({ count, lead, lines = 2 }: Props) {
  const { fontScale, height } = useWindowDimensions()
  return (
    <View>
      {Array.from({ length: rowCount(count, rowHeight(lead, lines, fontScale), height) }, (_, index) => (
        <Row key={index} lead={lead} lines={lines} title={null} />
      ))}
    </View>
  )
}
