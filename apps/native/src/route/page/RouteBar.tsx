import { useRootNavigationState } from 'expo-router'
import type { ComponentProps } from 'react'
import { Platform, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useHold } from '../../accessory/held'
import { topOfTab } from '../../accessory/topOfTab'
import { useLeaving } from '../../accessory/useLeaving'
import { SiblingPill } from '../../siblings/SiblingPill'
import type { Direction } from '../../ui/motion/step/travel'

type Props = Omit<ComponentProps<typeof SiblingPill>, 'onStep'> & {
  /** Whether it floats over the page, not on the tab bar. */
  floats: boolean
  /** `top` is where the page's scroll starts: on iOS that is below zero, under the header. */
  onStep: (sibling: string, direction: Direction, top: number) => void
  /** The page's own key. */
  page: string
}

/** The sibling bar: on the tab bar where iOS has that at the bottom, else at the bottom of the page. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on iPhone, iPad and a phone
export function RouteBar({ action, floats, nav, onStep, page }: Props) {
  const { bottom, top } = useSafeAreaInsets()
  const leaving = useLeaving()
  const front = topOfTab(useRootNavigationState()) === page && !leaving
  const bar = { action, nav, onStep: (sibling: string, direction: Direction) => onStep(sibling, direction, -top) }
  useHold(front && (Platform.OS === 'android' || !floats), bar)
  if (!floats) return null
  return (
    <View
      pointerEvents="box-none"
      style={{ bottom: Platform.OS === 'ios' ? bottom - 12 : 0, left: 0, position: 'absolute', right: 0, top: 0 }}
    >
      <SiblingPill {...bar} />
    </View>
  )
}
