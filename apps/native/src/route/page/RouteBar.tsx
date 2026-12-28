import type { ComponentProps } from 'react'
import { Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useBarInset } from '../../shell/barInset'
import { SiblingPill } from '../../siblings/SiblingPill'
import type { Direction } from '../../ui/motion/step/travel'

type Props = Omit<ComponentProps<typeof SiblingPill>, 'onStep'> & {
  /** `top` is where the page's scroll starts: on iOS that is below zero, under the header. */
  onStep: (sibling: string, direction: Direction, top: number) => void
}

/** The sibling bar above the tabs. On Android it keeps clear of the system's own bar by itself. */
export function RouteBar({ onStep, ...props }: Props) {
  const { bottom, top } = useSafeAreaInsets()
  const inset = useBarInset()
  const above = Platform.OS === 'ios' ? bottom - 12 : Math.max(0, inset - bottom)
  return (
    <View pointerEvents="box-none" style={{ bottom: above, left: 0, position: 'absolute', right: 0, top: 0 }}>
      <SiblingPill {...props} onStep={(sibling, direction) => onStep(sibling, direction, -top)} />
    </View>
  )
}
