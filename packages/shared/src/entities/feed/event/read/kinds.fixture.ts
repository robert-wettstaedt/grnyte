/**
 * One stored event of each kind, as a device holds it, with the sentence the web says for it. Both apps read these rows
 * through the shared statement and their own mapper, so neither can drift from the other. Ada (1) is the reader.
 */
interface Kind {
  changes?: { column: string; from?: string; to?: string }[]
  /** Its columns, beside the ones every event has. */
  event: Record<string, number | string>
  sentence: string
}

const ADA = 1
const TOMAS = 2
const MARA = 5
const INVITED = 'lea@example.com'

export const KINDS: Kind[] = [
  { event: { actor_fk: TOMAS, area_fk: 10, verb: 'create' }, sentence: 'Tomas added the area Steinbruch' },
  {
    changes: [{ column: 'name', from: 'Steinbruch Nord', to: 'Steinbruch' }],
    event: { actor_fk: TOMAS, area_fk: 10, verb: 'update' },
    sentence: 'Tomas renamed Steinbruch',
  },
  {
    event: { actor_fk: TOMAS, area_fk: 19, metadata: '{"blocks":2,"routes":9}', verb: 'delete' },
    sentence: 'Tomas deleted the area Unnamed',
  },
  { event: { actor_fk: TOMAS, block_fk: 20, verb: 'create' }, sentence: 'Tomas added the block Nordblock' },
  // Without a name it goes by its place.
  { event: { actor_fk: TOMAS, block_fk: 21, verb: 'create' }, sentence: 'Tomas added the block Block 3' },
  { event: { actor_fk: TOMAS, block_fk: 29, verb: 'delete' }, sentence: 'Tomas deleted the block Unnamed' },
  { event: { actor_fk: ADA, route_fk: 30, verb: 'create' }, sentence: 'You added the route Riss' },
  {
    changes: [
      { column: 'name', from: 'Rise', to: 'Riss' },
      { column: 'description', to: 'Sit start.' },
    ],
    event: { actor_fk: TOMAS, route_fk: 30, verb: 'update' },
    sentence: 'Tomas edited Riss',
  },
  { event: { actor_fk: TOMAS, route_fk: 31, verb: 'create' }, sentence: 'Tomas added the route Unnamed' },
  { event: { actor_fk: TOMAS, route_fk: 39, verb: 'delete' }, sentence: 'Tomas deleted the route Unnamed' },
  { event: { actor_fk: MARA, ascent_fk: 40, verb: 'create' }, sentence: 'Mara flashed Riss' },
  {
    changes: [{ column: 'notes', from: 'Hard.', to: 'Soft.' }],
    event: { actor_fk: TOMAS, ascent_fk: 40, verb: 'update' },
    sentence: 'Tomas edited Mara’s ascent of Riss',
  },
  {
    event: { actor_fk: TOMAS, ascent_fk: 49, metadata: '{"climberFk":5,"climberName":"Mara"}', verb: 'delete' },
    sentence: 'Tomas removed Mara’s ascent of Unnamed',
  },
  { event: { actor_fk: MARA, file_fk: 'photo', verb: 'add' }, sentence: 'Mara added a photo to their ascent of Riss' },
  { event: { actor_fk: TOMAS, file_fk: 'video', verb: 'add' }, sentence: 'Tomas added a video to Riss' },
  {
    event: { actor_fk: TOMAS, metadata: 'photo', route_fk: 30, verb: 'remove' },
    sentence: 'Tomas removed a photo from Riss',
  },
  { event: { actor_fk: MARA, subject_fk: MARA, verb: 'accept' }, sentence: 'Mara joined' },
  { event: { actor_fk: MARA, subject_fk: MARA, verb: 'leave' }, sentence: 'Mara left the region' },
  { event: { actor_fk: TOMAS, subject_fk: MARA, verb: 'remove' }, sentence: 'Tomas removed Mara from the region' },
  {
    changes: [{ column: 'role', from: 'region_user', to: 'region_maintainer' }],
    event: { actor_fk: TOMAS, subject_fk: MARA, verb: 'update' },
    sentence: 'Tomas changed the role of Mara',
  },
  {
    event: { actor_fk: TOMAS, metadata: INVITED, subject_fk: TOMAS, verb: 'invite' },
    sentence: 'Tomas invited lea@example.com',
  },
  // A revoked invitation names who invited, too.
  {
    event: { actor_fk: TOMAS, metadata: INVITED, subject_fk: TOMAS, verb: 'remove' },
    sentence: 'Tomas revoked the invite for lea@example.com',
  },
  {
    event: { actor_fk: TOMAS, batch: 'guide', batch_size: 5, block_fk: 20, verb: 'create' },
    sentence: 'Tomas imported 5 changes from the guidebook',
  },
]

const quoted = (value: number | string) => (typeof value === 'number' ? String(value) : `'${value}'`)
const insert = (table: string, row: Record<string, number | string>) =>
  `insert into ${table} (${Object.keys(row).join(', ')}) values (${Object.values(row).map(quoted).join(', ')})`

/** Areas, blocks and routes 19, 29 and 39 and ascent 49 are deleted, so no device holds them. */
const WORLD = [
  `insert into users (id, nid, username) values ('1', ${ADA}, 'Ada'), ('2', ${TOMAS}, 'Tomas'), ('5', ${MARA}, 'Mara')`,
  `insert into areas (id, nid, name, region_fk) values ('a10', 10, 'Steinbruch', 1)`,
  `insert into blocks (id, nid, name, "order", area_fk, region_fk) values
    ('b20', 20, 'Nordblock', 0, 10, 1), ('b21', 21, '', 2, 10, 1)`,
  `insert into routes (id, nid, name, block_fk, region_fk, user_grade_fk, user_rating) values
    ('r30', 30, 'Riss', 20, 1, 12, 3), ('r31', 31, ' ', 20, 1, null, null)`,
  `insert into ascents (id, uuid, nid, created_by, date_time, grade_fk, humidity, notes, rating, region_fk, route_fk,
     temperature, type) values ('s40', 's40', 40, ${MARA}, '2026-10-03', 11, 45, 'Soft.', 2, 1, 30, 8, 'flash')`,
  `insert into bunny_streams (id, readiness, region_fk) values ('stream', 'ready', 1)`,
  `insert into files (id, path, created_at, created_by, ascent_fk, route_fk, bunny_stream_fk, region_fk, width, height)
    values ('photo', '/1.jpg', '2026-10-03T10:00:00Z', ${MARA}, 40, null, null, 1, 400, 300),
      ('video', '', '2026-10-03T10:00:00Z', ${TOMAS}, null, 30, 'stream', 1, null, null)`,
]

/** What a device holds. A day for each event keeps them from folding into one entry; the first kind is the newest. */
export const KINDS_SQL: string[] = [
  ...WORLD,
  ...KINDS.flatMap(({ changes = [], event }, index) => {
    const nid = 100 + index
    const created_at = new Date(Date.UTC(2026, 10, 30 - index, 10)).toISOString()
    return [
      insert('events', { created_at, feed_recent: 1, id: String(nid), nid, region_fk: 1, ...event }),
      ...changes.map(({ column, from, to }, at) =>
        insert('changes', {
          column_name: column,
          created_at,
          event_fk: nid,
          id: `${nid}-${at}`,
          nid: nid * 10 + at,
          region_fk: 1,
          ...(from != null && { old_value: from }),
          ...(to != null && { new_value: to }),
        }),
      ),
    ]
  }),
]
