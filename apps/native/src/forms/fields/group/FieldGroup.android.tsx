import { Children, isValidElement, type ReactNode } from 'react'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { PlaceContext } from './PlaceContext'

/**
 * Up to three related fields, joined. What comes after the form has opened fades in (`FormBody`). `moves`: the fields slide to a new place.
 * Not in a form that opens: Compose reports its heights late, so the fields of a form that opens would slide apart.
 */
export function FieldGroup({ children, moves }: { children: ReactNode; moves?: boolean }) {
  const fields = Children.toArray(children)
  const { fadeIn, spring } = useLayoutMotion()
  const layout = moves ? spring : undefined
  return (
    <Animated.View entering={fadeIn} layout={layout} style={{ gap: 2 }}>
      <LayoutAnimationConfig skipEntering>
        {fields.map((field, index) => (
          // The field's own key: another one appearing before it must not take its text and focus.
          <PlaceContext
            key={isValidElement(field) ? field.key : index}
            value={{ first: index === 0, last: index === fields.length - 1 }}
          >
            <Animated.View entering={fadeIn} layout={layout}>
              {field}
            </Animated.View>
          </PlaceContext>
        ))}
      </LayoutAnimationConfig>
    </Animated.View>
  )
}
