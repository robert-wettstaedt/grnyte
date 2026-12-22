import { Link, Stack } from 'expo-router'
import { FlatList } from 'react-native'
import { useBarInset } from '../../../shell/barInset'
import { useTheme } from '../../../theme/useTheme'

const ROWS = Array.from({ length: 60 }, (_, index) => String(index + 1))

/** Temporary rows, to check that content scrolls clear of the bar. */
export default function Feed() {
  const barInset = useBarInset()
  const { tint } = useTheme()
  return (
    <>
      <Stack.Screen options={{ title: 'Feed' }} />
      <FlatList
        contentContainerStyle={{ paddingBottom: barInset }}
        data={ROWS}
        keyExtractor={(row) => row}
        renderItem={({ item }) => (
          <Link href={`/feed/${item}`} style={{ color: tint, fontSize: 16, padding: 16 }} testID={`event${item}`}>
            Event {item}
          </Link>
        )}
      />
    </>
  )
}
