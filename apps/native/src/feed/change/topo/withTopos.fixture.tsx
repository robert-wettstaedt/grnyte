import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncContext } from '@powersync/react'
import { PowerSyncDatabase } from '@powersync/react-native'
import type { Decorator } from '@storybook/react-native'

// A database of its own that never connects.
const database = new PowerSyncDatabase({ database: { dbFilename: 'topo-story.sqlite' }, schema: deviceSchema })
void database.writeTransaction(async (tx) => {
  for (const table of ['blocks', 'files', 'routes', 'topo_routes', 'topos']) await tx.execute(`delete from ${table}`)
  const topos = [
    { height: 3000, id: 1, path: '/topo.jpg', width: 4000 },
    { height: 4000, id: 2, path: '/upright.jpg', width: 3000 },
    { height: 3000, id: 3, path: '/fail.jpg', width: 4000 },
    ...Array.from({ length: 25 }, (_, index) => ({
      height: 3000,
      id: 101 + index,
      path: `/${index}.jpg`,
      width: 4000,
    })),
  ]
  for (const { height, id, path, width } of topos) {
    await tx.execute('insert into files (id, path, width, height) values (?, ?, ?, ?)', [`f${id}`, path, width, height])
    await tx.execute(`insert into topos (id, nid, block_fk, file_fk, "order") values (uuid(), ?, 1, ?, ?)`, [
      id,
      `f${id}`,
      id,
    ])
    await tx.execute(
      `insert into topo_routes (id, nid, topo_fk, route_fk, path, top_type) values
        (uuid(), ?1 * 10, ?1, 2, 'M0.15,0.8 L0.3,0.55 L0.35,0.25 Z', 'top'),
        (uuid(), ?1 * 10 + 1, ?1, 3, 'M0.5,0.85 L0.55,0.5 L0.5,0.15 Z M0.6,0.8', 'topout'),
        (uuid(), ?1 * 10 + 2, ?1, 5, 'M0.9,0.8 L0.92,0.3 Z', 'top')`,
      [id],
    )
  }
  await tx.execute(`insert into blocks (id, nid, name) values (uuid(), 1, 'Nordblock')`)
  await tx.execute(`insert into routes (id, nid, name, block_fk, user_grade_fk) values
    (uuid(), 2, 'Rampe', 1, 9), (uuid(), 3, 'Platte', 1, 14), (uuid(), 5, 'Riss', 1, 20)`)
})

/** For a story about changed topos: 1 is wide, 2 upright, the photo of 3 does not load, and there are 101 to 125. */
export const withTopos: Decorator = (Story) => (
  <PowerSyncContext.Provider value={database}>
    <Story />
  </PowerSyncContext.Provider>
)
