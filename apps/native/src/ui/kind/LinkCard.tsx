import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { m } from '../../paraglide/messages'
import type { RowTopo } from '../../topo/data/topoQuery'
import { groupRow, SEPARATOR } from '../group'
import { useLayoutMotion } from '../motion/useLayoutMotion'
import { kindOf, type KindName } from './kind'
import { LinkRow } from './LinkRow'
import { useRowGround } from './rowGround'

export interface CardLink {
  /** What stands before the arrow, and the same in words. */
  end?: ReactNode
  key: string
  kind: KindName
  name: string
  onPress: () => void
  spoken?: string
  topo?: RowTopo
  /** What it lies in, where the page does not say so. */
  within?: string
}

interface Props {
  /** The heading above says what all of them are: the rows say it only to a screen reader. */
  alike?: boolean
  links: readonly CardLink[]
}

/** Areas, blocks and routes as the rows of one card. One that comes or goes fades, and the others make room. */
export function LinkCard({ alike = false, links }: Props) {
  const ground = useRowGround()
  const { fadeInLate, fadeOutFast, spring } = useLayoutMotion()
  return (
    // The rows of a card that goes as a whole go with it at once.
    <LayoutAnimationConfig skipExiting>
      {/* Not flattened, or the rows would slide with whatever grows above the card. */}
      <View collapsable={false}>
        {/* On iOS one card behind the rows, or the page shows between two of them while they close up. */}
        {SEPARATOR && <Animated.View layout={spring} style={[StyleSheet.absoluteFill, groupRow(true, true), ground]} />}
        <LayoutAnimationConfig skipEntering>
          {links.map(({ end, key, kind, name, onPress, spoken, topo, within }, index) => {
            const { icon, word } = kindOf(kind)
            const detail = within ? `${word} ${m.areas_inArea({ name: within })}` : word
            return (
              <Animated.View entering={fadeInLate} exiting={fadeOutFast} key={key} layout={spring}>
                <LinkRow
                  bare={SEPARATOR != null}
                  detail={alike ? undefined : detail}
                  end={end}
                  first={index === 0}
                  icon={icon}
                  last={index === links.length - 1}
                  name={name}
                  onPress={onPress}
                  spoken={alike ? [detail, spoken].filter(Boolean).join(', ') : spoken}
                  testID={`link-${key}`}
                  topo={topo}
                />
              </Animated.View>
            )
          })}
        </LayoutAnimationConfig>
      </View>
    </LayoutAnimationConfig>
  )
}
