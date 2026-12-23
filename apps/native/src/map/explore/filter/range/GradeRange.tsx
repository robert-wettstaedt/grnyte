import { rungSpans, scaleRungs, type Grade, type GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { barHeight, moveThumb, rungCounts, rungOf } from '@grnyte/shared/entities/guidebook/grade/range'
import { getGradeColor } from '@grnyte/shared/theme/colors'
import { useState } from 'react'
import { Platform, View } from 'react-native'
import { m } from '../../../../paraglide/messages'
import { ThemedText } from '../../../../theme/ThemedText'
import { TOUCH } from './GradeThumb'
import { GradeTrack } from './GradeTrack'
import { SteadyText } from './SteadyText'

interface Props {
  /** Routes per grade id. Absent while they are not known, which hides the bars. */
  countByGrade?: ReadonlyMap<number, number>
  /** Low to high; `value` counts in these. */
  grades: Grade[]
  onChange: (value: [min: number, max: number]) => void
  scale: GradingScale
  value: [min: number, max: number]
}

const BARS = 48

/** Two thumbs over the grades of the reader's scale, below a bar for the routes of each. */
export function GradeRange({ countByGrade, grades, onChange, scale, value }: Props) {
  const [width, setWidth] = useState(0)

  const rungs = scaleRungs(grades, scale)
  const spans = rungSpans(grades, rungs)
  const [low, high] = [rungOf(spans, value[0]), rungOf(spans, value[1])]
  const labels = rungs.map(({ label }) => label)
  const ends = [labels[low] ?? '—', labels[high] ?? '—']
  const counts = rungCounts(grades, spans, countByGrade)
  const tallest = Math.max(0, ...counts)
  const step = rungs.length > 1 ? width / (rungs.length - 1) : 0
  const disabled = countByGrade != null && tallest === 0
  const move = (thumb: 0 | 1, rung: number) => {
    if (!disabled) onChange(moveThumb(spans, value, thumb, rung))
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', gap: 8, justifyContent: 'space-between' }}>
        <ThemedText maxFontSizeMultiplier={2} numberOfLines={1} style={{ fontSize: 17 }}>
          {m.filter_grade()}
        </ThemedText>
        <View accessibilityLabel={ends.join(' – ')} accessible style={{ flexDirection: 'row' }} testID="gradeRange">
          <SteadyText align="flex-end" options={labels} text={ends[0]} />
          <SteadyText align="center" options={[' – ']} text=" – " />
          <SteadyText align="flex-start" options={labels} text={ends[1]} />
        </View>
      </View>
      {/* Its height stays without bars, so the thumbs do not jump. */}
      <View
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        style={{ height: BARS, marginHorizontal: TOUCH / 2, marginTop: 8 }}
      >
        {width > 0 &&
          tallest > 0 &&
          rungs.map(({ id }, i) => (
            <View
              key={id}
              style={{
                backgroundColor: getGradeColor(id),
                bottom: 0,
                height: `${barHeight(counts[i], tallest)}%`,
                left: i * step - 2,
                opacity: i >= low && i <= high ? 1 : 0.3,
                position: 'absolute',
                width: 4,
              }}
            />
          ))}
      </View>
      {/* The track starts on its grades, so it waits for its width. Material's thumbs are as tall as its touch area. */}
      <View style={{ height: TOUCH, marginTop: Platform.OS === 'android' ? 8 : 0 }}>
        {width > 0 && <GradeTrack disabled={disabled} ends={[low, high]} labels={labels} onMove={move} width={width} />}
      </View>
    </View>
  )
}
