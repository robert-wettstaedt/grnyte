import { buildCollections } from '@grnyte/shared/powersync/collections'
import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncDatabase } from '@powersync/react-native'
import { useLiveQuery } from '@tanstack/react-db'
import { useEffect, useState } from 'react'
import { Text } from 'react-native'

// Temporary smoke of the native database (task 1.5); deleted once seen on both platforms.
const db = new PowerSyncDatabase({ database: { dbFilename: 'smoke.sqlite' }, schema: deviceSchema })
const reports = buildCollections(db).content_reports

export function Smoke() {
  const [pins, setPins] = useState<number | string>('...')
  const { data } = useLiveQuery((q) => q.from({ r: reports }))

  useEffect(() => {
    void (async () => {
      try {
        await db.execute('delete from undo_pins')
        await db.execute('delete from content_reports')
        await db.execute("insert into undo_pins (id, created_at) values ('a', 'now')")
        await db.execute("insert into content_reports (id, note) values ('a', 'x')")
        const row = await db.get<{ n: number }>('select count(*) as n from undo_pins')
        setPins(row.n)
      } catch (error) {
        setPins(String(error))
      }
    })()
  }, [])

  return (
    <Text style={{ padding: 24, textAlign: 'center' }} testID="smoke">
      local rows {pins}, collection rows {data.length}
    </Text>
  )
}
