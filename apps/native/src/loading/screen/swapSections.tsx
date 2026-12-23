import type { ReactNode } from 'react'
import { View } from 'react-native'
import icon from '../../../assets/icon.png'
import { Placeholder } from '../Placeholder'
import { Row } from '../row/Row'
import { RowPlaceholders } from '../row/RowPlaceholders'

const CHART = { borderRadius: 12, height: 120 }
const ROUTES = ['Kante', 'Riss', 'Platte']

export type Sections = { chart: ReactNode; detail: null | string; image: number | undefined; rows: ReactNode }

/** The row that opened the screen carried the name, so only the detail line waits. */
export const LOADING: Sections = {
  chart: <Placeholder style={CHART} />,
  detail: null,
  image: undefined,
  rows: <RowPlaceholders count={ROUTES.length} lead="thumb" />,
}

export const LOADED: Sections = {
  chart: <View style={[CHART, { backgroundColor: '#7b45a8' }]} />,
  detail: 'Sandstone, 3 routes',
  image: icon,
  rows: ROUTES.map((name) => (
    <Row
      detail="7a"
      key={name}
      lead="thumb"
      leadContent={<View style={{ backgroundColor: '#7b45a8', flex: 1 }} />}
      title={name}
    />
  )),
}
