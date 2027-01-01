import type { RefusedWrite } from '@grnyte/shared/forms/was'
import type { BlockDetail } from '../model/dto'

export type Pin = { estimated: boolean; lat: number; long: number }

type Spot = { lat: number | string; long: number | string }

/** Always in this key order: pins are compared by their JSON. */
export const pinOf = (spot: null | Spot, estimated: boolean): null | Pin =>
  spot && { estimated, lat: Number(spot.lat), long: Number(spot.long) }

/** What a block edit form loads. Also the basis of its `was`. */
export const blockEditSeed = ({ description, geolocation, rawName }: BlockDetail) => ({
  description,
  name: rawName,
  pin: pinOf(geolocation ?? null, geolocation?.estimated ?? false),
})

const isMove = (write: RefusedWrite) => !('name' in write)
const changesPin = (write: RefusedWrite) => 'pin' in (write.was ?? {})

/** A refused group, oldest first, with each pin it changed as one value. An edit carries `name`, a pin move does not. */
export function withPins(writes: RefusedWrite[], device: null | Pin): RefusedWrite[] {
  const replaced = writes.find((write) => !isMove(write) && changesPin(write))?.was?.pin as null | Pin | undefined
  let estimated = (replaced ?? device)?.estimated ?? false
  return writes.map((write) => {
    if (isMove(write)) return movedPin(write, estimated)
    if (!changesPin(write)) return write
    const pin = editedPin(write)
    estimated = pin?.estimated ?? false
    return { ...write, pin }
  })
}

/** The pin an edit wrote; without coordinates it removed it. */
function editedPin({ estimated, lat, long }: RefusedWrite): null | Pin {
  return lat == null || lat === '' ? null : pinOf({ lat, long } as Spot, estimated === 'true')
}

/** A pin move, which stores only coordinates and keeps the rough-guess flag it found. */
function movedPin(write: RefusedWrite, estimated: boolean): RefusedWrite {
  const was = write.was as null | Spot | undefined
  return { pin: pinOf(write as unknown as Spot, estimated), was: { pin: pinOf(was ?? null, estimated) } }
}
