import { StyleSheet, Text } from 'react-native'
import { LoadingText } from '../../loading/LoadingText'
import { useTheme } from '../../theme/useTheme'
import type { SentencePart } from './words'

/** An entry's sentence, its names bold, or a bar while it waits. It wraps and is never cut off. */
export function Sentence({ parts }: { parts: SentencePart[] | undefined }) {
  const { muted, text } = useTheme()
  if (parts == null) return <LoadingText style={styles.sentence} value={undefined} />
  return (
    <Text style={[styles.sentence, { color: text }]}>
      {parts.map((part, index) => (
        <Text key={index} style={part.kind === 'name' ? styles.name : part.kind === 'unnamed' && { color: muted }}>
          {part.text}
        </Text>
      ))}
    </Text>
  )
}

/** The height of one line of it, before the text grows. */
export const SENTENCE_LINE = 22

const styles = StyleSheet.create({
  name: { fontWeight: '600' },
  sentence: { fontSize: 16, lineHeight: SENTENCE_LINE },
})
