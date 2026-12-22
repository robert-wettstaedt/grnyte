import en from '@grnyte/shared/messages/en'
import { settle, type Subject } from '@grnyte/shared/queue/queue'
import { sharedQueueable } from '@grnyte/shared/queue/queueable'
import { usePowerSync, useQuery } from '@powersync/react'
import { useEffect, useState } from 'react'
import { Button, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { subjectLine } from '../../sync/refusal'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'

type Row = { args: string; id: string; message: null | string; name: string }

/** Temporary, until the overlays (#1270): every refusal stays over the app until dismissed, as the web's notice. */
export function Refusals() {
  const db = usePowerSync()
  const insets = useSafeAreaInsets()
  const { surface } = useTheme()
  // Roots only: a write refused under another one shows with it.
  const { data } = useQuery<Row>(
    `select id, name, args, message from write_outcomes o where status = 'refused' and (cause is null or cause = id
       or not exists (select 1 from write_outcomes r where r.id = o.cause and r.status = 'refused')) order by created_at`,
  )
  const [subjects, setSubjects] = useState<Record<string, Subject | undefined>>({})

  useEffect(() => {
    let live = true
    void Promise.all(
      data.map(async (row) => {
        const subject = await sharedQueueable[row.name]?.describe?.(JSON.parse(row.args) as never, db)
        return [row.id, subject] as const
      }),
    ).then((read) => live && setSubjects(Object.fromEntries(read)))
    return () => {
      live = false
    }
  }, [data, db])

  if (data.length === 0) return null
  return (
    // At the top: at the bottom it would cover the tab bar.
    <View style={{ gap: 8, left: 0, padding: 16, position: 'absolute', right: 0, top: insets.top }} testID="refusals">
      {data.map((row) => {
        const subject = subjects[row.id]
        return (
          <View key={row.id} style={{ backgroundColor: surface, borderRadius: 12, gap: 8, padding: 16 }}>
            <ThemedText style={{ fontWeight: '600' }}>
              {subject == null ? en.queued_refusedTitle : subjectLine(subject)}
            </ThemedText>
            {row.message == null ? null : <ThemedText>{row.message}</ThemedText>}
            <Button onPress={() => void settle(db, row.id)} testID="refusalDismiss" title={en.queued_dismiss} />
          </View>
        )
      })}
    </View>
  )
}
