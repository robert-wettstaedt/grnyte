import { SyncStreamConnectionMethod } from '@powersync/common'
import { useQuery } from '@powersync/react'
import { useState, type ReactNode } from 'react'
import { Button, Platform, ScrollView, Share, Text } from 'react-native'
import { app, VERSION } from '../../sync/native'
import { useMeasure } from './useMeasure'
import { useSoak } from './useSoak'
import { useTestAscent } from './useTestAscent'

// Temporary: the early run's instrument (#1150 deletes it). A developer's tool, so its labels are English literals.

const { HTTP, WEB_SOCKET } = SyncStreamConnectionMethod

export function Debug({ signOut }: { signOut: ReactNode }) {
  const [transport, setTransport] = useState(app.transport())
  const other = transport === HTTP ? WEB_SOCKET : HTTP
  const measure = useMeasure(transport)
  const ascent = useTestAscent()
  const soak = useSoak()
  const counts = useQuery<Record<string, number>>(
    `select (select count(*) from areas) as areas, (select count(*) from blocks) as blocks,
       (select count(*) from routes) as routes, (select count(*) from ascents) as ascents`,
  ).data[0]

  // Shared as text: numbers only, no account, region or route name.
  const lines = [
    `grnyte ${VERSION}, ${Platform.OS} ${Platform.Version}, ${transport}`,
    ...measure.lines,
    `rows: ${JSON.stringify(counts ?? {})}`,
    ...ascent.lines,
    ...soak.lines,
  ]

  return (
    <ScrollView contentContainerStyle={{ gap: 8, padding: 24, paddingTop: 64 }}>
      {lines.map((line) => (
        <Text key={line} testID="line">
          {line}
        </Text>
      ))}
      <Button onPress={() => setTransport(app.transport(other))} title={`Switch to ${other}`} />
      {ascent.controls}
      {soak.controls}
      {measure.controls}
      <Button onPress={() => void Share.share({ message: lines.join('\n') })} title="Share results" />
      {signOut}
    </ScrollView>
  )
}
