import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ReactNode } from 'react'
import { Button, ScrollView, Text, View } from 'react-native'
import icon from '../../../assets/icon.png'
import { useLoadingColors } from '../colors'
import { LoadingImage } from '../image/LoadingImage'
import { LoadingText } from '../LoadingText'
import { Placeholder } from '../Placeholder'
import { Row, ROW_TEXT } from '../row/Row'
import { RowPlaceholders } from '../row/RowPlaceholders'
import { LoadingScreen } from './LoadingScreen'

const HEADING = { fontSize: 22, fontWeight: '700', lineHeight: 28 } as const
const CHART = { borderRadius: 12, height: 120 }
const ROUTES = ['Kante', 'Riss', 'Platte']

type Sections = { chart: ReactNode; detail: null | string; image: number | undefined; rows: ReactNode }

/** The row that opened the screen carried the name, so only the detail line waits. */
const LOADING: Sections = {
  chart: <Placeholder style={CHART} />,
  detail: null,
  image: undefined,
  rows: <RowPlaceholders count={ROUTES.length} lead="thumb" />,
}

const LOADED: Sections = {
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

type Heights = Record<string, number>

function Body({ onHeights, sections }: { onHeights: (name: string, height: number) => void; sections: Sections }) {
  const color = useLoadingColors().ink
  return (
    <View style={{ gap: 12 }}>
      <Measured onHeight={(height) => onHeights('header', height)}>
        <LoadingText style={[HEADING, { color }]} value="Bahratal" />
        <LoadingText style={[ROW_TEXT.detail, { color }]} value={sections.detail} width="40%" />
      </Measured>
      <Measured onHeight={(height) => onHeights('chart', height)}>{sections.chart}</Measured>
      <Measured onHeight={(height) => onHeights('image', height)}>
        <LoadingImage height={900} resizeMode="cover" source={sections.image} width={1600} />
      </Measured>
      <Measured onHeight={(height) => onHeights('rows', height)}>{sections.rows}</Measured>
    </View>
  )
}

function Measured({ children, onHeight }: { children: ReactNode; onHeight: (height: number) => void }) {
  return <View onLayout={(event) => onHeight(Math.round(event.nativeEvent.layout.height * 100) / 100)}>{children}</View>
}

/** Swaps a screen between loading and loaded, and prints each section's height in both states. */
function Screen() {
  const [state, setState] = useState<'loaded' | 'loading'>('loading')
  const [heights, setHeights] = useState<{ loaded: Heights; loading: Heights }>({ loaded: {}, loading: {} })
  const color = useLoadingColors().ink
  return (
    <LoadingScreen>
      <ScrollView contentContainerStyle={{ gap: 12, padding: 16 }}>
        <Button
          onPress={() => setState(state === 'loaded' ? 'loading' : 'loaded')}
          title={state === 'loaded' ? 'Show loading' : 'Show loaded'}
        />
        {/* A new key per state: a box that keeps its size reports no second layout. */}
        <Body
          key={state}
          onHeights={(name, height) => setHeights((all) => ({ ...all, [state]: { ...all[state], [name]: height } }))}
          sections={state === 'loaded' ? LOADED : LOADING}
        />
        {Object.keys(heights.loading).map((name) => (
          <Text key={name} style={{ color }}>
            {name}: loading {heights.loading[name]}, loaded {heights.loaded[name]},{' '}
            {heights.loading[name] === heights.loaded[name] ? 'same' : 'DIFFERENT'}
          </Text>
        ))}
      </ScrollView>
    </LoadingScreen>
  )
}

const meta = { component: LoadingScreen } satisfies Meta<typeof LoadingScreen>
export default meta

export const Swap: StoryObj<typeof meta> = { args: { children: null }, render: () => <Screen /> }
