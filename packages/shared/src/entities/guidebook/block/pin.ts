import type { Transaction } from '@powersync/common'
import { deviceNid } from '#queue/queue'

/** As the server's `attachGeolocation` / `moveGeolocation` / `removeGeolocation`: a first pin gets a device row the block points at. */
export async function writePin(
  tx: Transaction,
  blockId: number,
  pin: null | { estimated?: boolean; lat: number; long: number },
) {
  const block = await tx.get<{ geolocation_fk: null | number; region_fk: number }>(
    'select geolocation_fk, region_fk from blocks where nid = ?',
    [blockId],
  )
  if (pin == null) {
    if (block.geolocation_fk == null) return
    await tx.execute('update blocks set geolocation_fk = null where nid = ?', [blockId])
    await tx.execute('delete from geolocations where nid = ?', [block.geolocation_fk])
  } else if (block.geolocation_fk == null) {
    const nid = deviceNid()
    await tx.execute(
      // PowerSync's SQL `uuid()`: React Native has no `crypto`.
      'insert into geolocations (id, nid, block_fk, estimated, lat, long, region_fk) values (uuid(), ?, ?, ?, ?, ?, ?)',
      [nid, blockId, pin.estimated ? 1 : 0, pin.lat, pin.long, block.region_fk],
    )
    await tx.execute('update blocks set geolocation_fk = ? where nid = ?', [nid, blockId])
  } else {
    await tx.execute('update geolocations set lat = ?, long = ?, estimated = coalesce(?, estimated) where nid = ?', [
      pin.lat,
      pin.long,
      pin.estimated == null ? null : Number(pin.estimated),
      block.geolocation_fk,
    ])
  }
}
