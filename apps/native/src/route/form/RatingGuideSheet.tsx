import { Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { Sheet } from '../../ui/sheet/Sheet'

/** What to weigh in a rating. Outside the form: iOS's holds only SwiftUI. */
export function RatingGuideSheet({ onClose, open }: { onClose: () => void; open: boolean }) {
  const { bottom } = useSafeAreaInsets()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const points = [
    m.routes_form_ratingGuide1(),
    m.routes_form_ratingGuide2(),
    m.routes_form_ratingGuide3(),
    m.routes_form_ratingGuide4(),
    m.routes_form_ratingGuide5(),
  ]
  // One element: a screen reader reads it without a stop at each point.
  const text = (
    <View accessible>
      <ThemedText style={styles.text}>{m.routes_form_ratingGuideIntro()}</ThemedText>
      {points.map((point) => (
        <View key={point} style={styles.point}>
          <ThemedText style={styles.text}>•</ThemedText>
          <ThemedText style={[styles.text, styles.words]}>{point}</ThemedText>
        </View>
      ))}
    </View>
  )
  return (
    <Sheet onClose={onClose} open={open} tall={large} title={m.routes_form_ratingGuideTitle()}>
      {large ? (
        <ScrollView
          // Android's sheet keeps clear of the bar by itself.
          contentContainerStyle={{ paddingBottom: 16 + (Platform.OS === 'ios' ? bottom : 0), paddingHorizontal: 16 }}
          nestedScrollEnabled
        >
          {text}
        </ScrollView>
      ) : (
        <View style={{ paddingBottom: 16, paddingHorizontal: 16 }}>{text}</View>
      )}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  point: { flexDirection: 'row', gap: 8 },
  text: { fontSize: 16, lineHeight: 24 },
  words: { flex: 1 },
})
