import { View } from 'react-native'
import { useFieldLook } from '../../../../forms/fields/text/fieldLook.android'
import type { LocationPictureProps } from './LocationPicture'

/** As `LocationPicture.tsx`, with the corners of the form's fields. */
export function LocationPicture({ children, label }: LocationPictureProps) {
  const { box } = useFieldLook(false)
  return (
    <View accessibilityLabel={label} accessibilityRole="image" accessible style={[box, { overflow: 'hidden' }]}>
      {children}
    </View>
  )
}
