import { clickable, padding, testID } from '@expo/ui/jetpack-compose/modifiers'
import { useWindowDimensions } from 'react-native'
import { FieldRow } from '../../forms/fields/tapped/FieldRow.android'
import { m } from '../../paraglide/messages'
import { LARGE_TEXT } from '../../ui/a11y/textScale'

/** As `RatingGuide.tsx`, in the look of the fields around it. */
export function RatingGuide({ onOpen }: { onOpen: () => void }) {
  // Large text wraps past the row's own height, which is all the room around it otherwise.
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  return (
    <FieldRow
      below={false}
      failed={false}
      label={m.routes_form_ratingGuideTitle()}
      modifiers={[clickable(onOpen), testID('ratingGuide'), ...(large ? [padding(0, 12, 0, 12)] : [])]}
      name="ratingGuide"
    >
      {null}
    </FieldRow>
  )
}
