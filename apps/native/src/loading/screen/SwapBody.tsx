import { View } from 'react-native'
import { useLoadingColors } from '../colors'
import { LoadingImage } from '../image/LoadingImage'
import { LoadingText } from '../LoadingText'
import { ROW_TEXT } from '../row/Row'
import { Measured } from './Measured'
import type { Sections } from './swapSections'

const HEADING = { fontSize: 22, fontWeight: '700', lineHeight: 28 } as const

export function SwapBody({
  onHeights,
  sections,
}: {
  onHeights: (name: string, height: number) => void
  sections: Sections
}) {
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
