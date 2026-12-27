import { StyleSheet, Text } from 'react-native'
import { LoadingText } from '../../../loading/LoadingText'
import { useTheme } from '../../../theme/useTheme'
import type { SentencePart } from './words'

interface Props {
  /** Makes it small and gray, and ends it. */
  detail?: string
  parts: SentencePart[]
}

/** An entry's sentence, its names bold, or a bar while it waits. It wraps and is never cut off. */
export function Sentence({ detail, parts }: Props) {
  const { muted, text } = useTheme()
  const [size, color] = detail == null ? [styles.sentence, text] : [styles.small, muted]
  if (parts.some(({ kind }) => kind === 'waiting')) return <LoadingText style={size} value={undefined} />
  return (
    <Text style={[size, { color }]}>
      {parts.map((part, index) => (
        <Text key={index} style={part.kind === 'name' ? styles.name : part.kind === 'unnamed' && { color: muted }}>
          {part.text}
        </Text>
      ))}
      {/* The dot stays with the word before it. */}
      {detail != null && `\u00a0· ${detail}`}
    </Text>
  )
}

const styles = StyleSheet.create({
  name: { fontWeight: '600' },
  sentence: { fontSize: 16, lineHeight: 22 },
  small: { fontSize: 13, lineHeight: 18 },
})
