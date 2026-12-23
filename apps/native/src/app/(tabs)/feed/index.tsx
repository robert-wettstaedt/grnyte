import { Link, Stack } from 'expo-router'
import { FlatList } from 'react-native'
import { m } from '../../../paraglide/messages'
import { useBarInset } from '../../../shell/barInset'
import { useTheme } from '../../../theme/useTheme'

const ROWS = Array.from({ length: 60 }, (_, index) => String(index + 1))

/** Temporary rows, to check that content scrolls clear of the bar. */
export default function Feed() {
  const barInset = useBarInset()
  const { tint } = useTheme()
  return (
    <>
      <Stack.Screen options={{ title: m.tab_feed() }} />
      <FlatList
        contentContainerStyle={{ paddingBottom: barInset }}
        data={ROWS}
        keyExtractor={(row) => row}
        ListHeaderComponent={
          <>
            <Link href="/sample" style={{ color: tint, fontSize: 16, padding: 16 }} testID="sampleForm">
              Sample form
            </Link>
            <Link href="/steps" style={{ color: tint, fontSize: 16, padding: 16 }} testID="sampleSteps">
              Sample form with steps
            </Link>
          </>
        }
        renderItem={({ item }) => (
          <Link href={`/feed/${item}`} style={{ color: tint, fontSize: 16, padding: 16 }} testID={`event${item}`}>
            Event {item}
          </Link>
        )}
      />
    </>
  )
}
