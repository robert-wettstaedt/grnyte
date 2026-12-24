import { Children, isValidElement, type ReactNode } from 'react'
import { View } from 'react-native'
import { PlaceContext } from './PlaceContext'

/** Up to three related fields, joined. */
export function FieldGroup({ children }: { children: ReactNode }) {
  const fields = Children.toArray(children)
  return (
    <View style={{ gap: 2 }}>
      {fields.map((field, index) => (
        // The field's own key: another one appearing before it must not take its text and focus.
        <PlaceContext
          key={isValidElement(field) ? field.key : index}
          value={{ first: index === 0, last: index === fields.length - 1 }}
        >
          {field}
        </PlaceContext>
      ))}
    </View>
  )
}
