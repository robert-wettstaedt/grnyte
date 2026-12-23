import { useWindowDimensions } from 'react-native'
import { Placeholder } from '../../../loading/Placeholder'
import type { Look } from '../look'
import { InText } from './InText'

/** Holds the place of a reference's name until it is on the device. */
export function ArrivingName({ look }: { look: Look }) {
  const size = (look.text.fontSize ?? 16) * useWindowDimensions().fontScale
  return (
    <InText look={look} words="…">
      <Placeholder style={{ height: size * 0.9, width: size * 5 }} />
    </InText>
  )
}
