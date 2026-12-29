import { useEffect, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { groupRow, SEPARATOR } from '../group'
import { useLayoutMotion } from '../motion/useLayoutMotion'
import { CardRow, type CardLink } from './CardRow'
import { useRowGround } from './rowGround'

/** Above this the wait before the first row shows on a slow phone. */
const MANY = 20

interface Props {
  /** The heading above says what all of them are: the rows say it only to a screen reader. */
  alike?: boolean
  /** The last row, where the card shows only some: it leads to all of them. */
  foot?: ReactNode
  links: readonly CardLink[]
}

/** Areas, blocks and routes as the rows of one card. One that comes or goes fades, and the others make room. */
export function LinkCard({ alike, foot, links }: Props) {
  const ground = useRowGround()
  const { fadeInLate, fadeOutFast, spring } = useLayoutMotion()
  useEffect(() => {
    if (__DEV__ && links.length > MANY)
      console.warn(
        `[LinkCard] draws all ${links.length} rows at once: use a FlashList, see src/map/place/list/ for an example`,
      )
  }, [links.length])
  return (
    // The rows of a card that goes as a whole go with it at once.
    <LayoutAnimationConfig skipExiting>
      {/* Not flattened, or the rows would slide with whatever grows above the card. */}
      <View collapsable={false}>
        {/* On iOS one card behind the rows, or the page shows between two of them while they close up. */}
        {SEPARATOR && <Animated.View layout={spring} style={[StyleSheet.absoluteFill, groupRow(true, true), ground]} />}
        <LayoutAnimationConfig skipEntering>
          {links.map((link, index) => (
            <Animated.View entering={fadeInLate} exiting={fadeOutFast} key={link.key} layout={spring}>
              <CardRow alike={alike} first={index === 0} last={!foot && index === links.length - 1} link={link} />
            </Animated.View>
          ))}
          {foot && (
            <Animated.View entering={fadeInLate} exiting={fadeOutFast} key="foot" layout={spring}>
              {foot}
            </Animated.View>
          )}
        </LayoutAnimationConfig>
      </View>
    </LayoutAnimationConfig>
  )
}
