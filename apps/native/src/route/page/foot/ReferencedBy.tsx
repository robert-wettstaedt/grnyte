import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { m } from '../../../paraglide/messages'
import { groupRow, SEPARATOR, useGroupColors } from '../../../ui/group'
import { kindOf } from '../../../ui/kind/kind'
import { LinkRow } from '../../../ui/kind/LinkRow'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { SectionHeading } from '../../section/SectionHeading'
import type { Reference } from './references'

interface Props {
  onOpen: (reference: Reference) => void
  references: readonly Reference[]
}

/** The places whose description mentions a route, a row each. */
export function ReferencedBy({ onOpen, references }: Props) {
  const { group } = useGroupColors()
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  return (
    <>
      <SectionHeading title={m.reference_referencedBy()} />
      <View>
        {/* On iOS one card behind the rows, or the page shows between two of them while they close up. */}
        {SEPARATOR && (
          <Animated.View
            layout={spring}
            style={[StyleSheet.absoluteFill, groupRow(true, true), { backgroundColor: group }]}
          />
        )}
        <LayoutAnimationConfig skipEntering>
          {references.map((reference, index) => {
            const { icon, word } = kindOf(reference.kind)
            const key = `${reference.kind}-${reference.id}`
            return (
              <Animated.View entering={fadeIn} exiting={fadeOut} key={key} layout={spring}>
                <LinkRow
                  detail={reference.within ? `${word} ${m.areas_inArea({ name: reference.within })}` : word}
                  first={index === 0}
                  icon={icon}
                  last={index === references.length - 1}
                  name={reference.name}
                  onPress={() => onOpen(reference)}
                  testID={`reference-${key}`}
                />
              </Animated.View>
            )
          })}
        </LayoutAnimationConfig>
      </View>
    </>
  )
}
