import { SyncStreamConnectionMethod } from '@powersync/common'
import { useQuery } from '@powersync/react'
import { triggerTaskWorkerForTestingAsync } from 'expo-background-task'
import { router } from 'expo-router'
import { useState, type ReactNode } from 'react'
import { Button, Platform, ScrollView, Share } from 'react-native'
import { openPage } from '../../pages/onTab'
import { app, VERSION } from '../../sync/native'
import { ThemedText } from '../../theme/ThemedText'
import { useMeasure } from './useMeasure'
import { useSoak } from './useSoak'
import { useTestAscent } from './useTestAscent'

// Temporary: the early run's instrument (#1150 deletes it). A developer's tool, so its labels are English literals.

const { HTTP, WEB_SOCKET } = SyncStreamConnectionMethod

export function Debug({ notice, signOut }: { notice: ReactNode; signOut: ReactNode }) {
  const [transport, setTransport] = useState(app.transport())
  const other = transport === HTTP ? WEB_SOCKET : HTTP
  const measure = useMeasure(transport)
  const ascent = useTestAscent()
  const soak = useSoak()
  const [task, setTask] = useState('not run')
  const counts = useQuery<Record<string, number>>(
    `select (select count(*) from areas) as areas, (select count(*) from blocks) as blocks,
       (select count(*) from routes) as routes, (select count(*) from ascents) as ascents`,
  ).data[0]

  // Until the route page (#1333) links to the list: the route with the most ascents.
  const busiest = useQuery<{ route_fk: number }>(
    'select route_fk from ascents group by route_fk order by count(*) desc limit 1',
  ).data[0]

  // Shared as text: numbers only, no account, region or route name.
  const lines = [
    `grnyte ${VERSION}, ${Platform.OS} ${Platform.Version}, ${transport}`,
    ...measure.lines,
    `rows: ${JSON.stringify(counts ?? {})}`,
    ...ascent.lines,
    ...soak.lines,
    `background task: ${task}`,
  ]

  return (
    <ScrollView contentContainerStyle={{ gap: 8, padding: 24, paddingTop: 64 }}>
      {notice}
      {lines.map((line) => (
        <ThemedText key={line} testID="line">
          {line}
        </ThemedText>
      ))}
      <Button onPress={() => setTransport(app.transport(other))} title={`Switch to ${other}`} />
      {ascent.controls}
      {soak.controls}
      {measure.controls}
      {/* Debug builds only: runs the background task now. */}
      <Button
        onPress={() =>
          void triggerTaskWorkerForTestingAsync().then(
            (ran) => setTask(ran ? 'ran' : 'refused'),
            (error) => setTask(String(error)),
          )
        }
        testID="runTask"
        title="Run background task (iOS dev build only)"
      />
      <Button onPress={() => void Share.share({ message: lines.join('\n') })} title="Share results" />
      <Button onPress={() => router.navigate('/media')} testID="openMedia" title="Open the photos" />
      <Button
        disabled={busiest == null}
        onPress={() => openPage(`/routes/${busiest?.route_fk}/ascents`)}
        testID="openAscents"
        title="Open a route's ascents"
      />
      <Button onPress={() => router.navigate('/blocks')} testID="openTopos" title="Open the topos" />
      {signOut}
    </ScrollView>
  )
}
