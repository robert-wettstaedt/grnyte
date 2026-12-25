import { useCopy } from '../../../../handoff/useCopy'
import { m } from '../../../../paraglide/messages'
import { coordinates } from '../data/facts'
import { CoordinatesRow } from './CoordinatesRow'

interface Props {
  spot: { lat: number; long: number }
}

/** Where a parking spot is, to paste into another app. */
export function PlaceCoordinates({ spot }: Props) {
  const { copied, copy } = useCopy(m.parking_coordinatesCopied())
  const words = coordinates(spot)
  return <CoordinatesRow copied={copied} onCopy={() => void copy(words)} words={words} />
}
