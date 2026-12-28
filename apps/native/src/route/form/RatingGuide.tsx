import { Button } from '@expo/ui/swift-ui'
import { accessibilityIdentifier } from '@expo/ui/swift-ui/modifiers'
import { m } from '../../paraglide/messages'

/** A row of the rating's card that opens `RatingGuideSheet`. No arrow, which stands for another page. */
export const RatingGuide = ({ onOpen }: { onOpen: () => void }) => (
  <Button
    label={m.routes_form_ratingGuideTitle()}
    modifiers={[accessibilityIdentifier('ratingGuide')]}
    onPress={onOpen}
  />
)
