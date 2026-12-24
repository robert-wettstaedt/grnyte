import { TextField as MaterialField, Text } from '@expo/ui/jetpack-compose'
import { padding } from '@expo/ui/jetpack-compose/modifiers'

/** The last line of a Material field: "Optional", its hint or its error. */
export const FieldNote = ({ note }: { note?: string }) =>
  note != null && (
    <MaterialField.SupportingText>
      {/* Material leaves no space below it, where the field's fill ends. */}
      <Text modifiers={[padding(0, 0, 0, 8)]} style={{ typography: 'bodySmall' }}>
        {note}
      </Text>
    </MaterialField.SupportingText>
  )
