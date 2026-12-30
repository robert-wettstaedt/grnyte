import { DistanceLine } from '../../location/line/DistanceLine'
import { lineOf } from '../../location/line/line'
import { useAsking } from '../../location/line/useAsking'
import { wordsOf } from '../../location/line/words'
import { useMapLocation } from '../../location/read/LocationProvider'

interface Props {
  /** The place is the one in front. */
  front: boolean
  imperial: boolean
  spot: { lat: number; long: number }
}

/** How far a place is from the reader, once they want to know. */
export function PlaceDistance({ front, imperial, spot }: Props) {
  const { access, last, locate, looking } = useMapLocation()
  // Nothing before the system has said what the reader allowed: the line decides on its room once.
  const line = lineOf(access, last, spot)
  const { ask, waiting } = useAsking({
    answer: wordsOf(line, false, imperial).words,
    locate,
    looking,
    offered: front && line.kind === 'ask',
  })
  return access && <DistanceLine {...wordsOf(line, waiting, imperial)} onAsk={ask} />
}
