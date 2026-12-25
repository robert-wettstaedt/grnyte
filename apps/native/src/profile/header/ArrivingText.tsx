import { View, type StyleProp, type TextProps, type TextStyle } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { LoadingText } from '../../loading/LoadingText'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'

type Props = {
  /** The iOS text style whose growth it follows: a title grows less than body text. */
  ramp?: TextProps['dynamicTypeRamp']
  style: StyleProp<TextStyle>
  /** Nothing while it is on its way. */
  value: string | undefined
  /** How wide the placeholder is. */
  width: number
}

/** Text that fades in where its placeholder stood, and again when it changes. It wraps and is never cut off. */
export function ArrivingText({ ramp, style, value, width }: Props) {
  const { fadeIn } = useLayoutMotion()
  return (
    // What is there from the start does not fade.
    <LayoutAnimationConfig skipEntering>
      {value != null ? (
        <Animated.Text dynamicTypeRamp={ramp} entering={fadeIn} key={value} style={style}>
          {value}
        </Animated.Text>
      ) : (
        <View style={{ width }}>
          <LoadingText dynamicTypeRamp={ramp} style={style} value={undefined} width="100%" />
        </View>
      )}
    </LayoutAnimationConfig>
  )
}
