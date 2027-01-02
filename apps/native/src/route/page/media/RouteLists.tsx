import { useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { COLUMN } from '../../../ui/column'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { RouteAscents } from '../ascents/RouteAscents'
import { PageFoot } from '../foot/PageFoot'
import { RouteMedia } from './RouteMedia'

interface Props {
  originalGradeFk: number | undefined
  routeId: number
}

/** What people added to a route, and what the page ends with. In one view, so that the parts below slide with what opens
 *  here and not with the page above. */
export function RouteLists({ originalGradeFk, routeId }: Props) {
  const { spring } = useLayoutMotion()
  const [ascentsLoading, setAscentsLoading] = useState(true)
  const [mediaLoading, setMediaLoading] = useState(true)
  return (
    // Not flattened, or the parts below would slide with whatever grows above the lists.
    <View collapsable={false}>
      <SafeAreaView edges={['left', 'right']}>
        <View style={COLUMN}>
          <RouteAscents onLoading={setAscentsLoading} originalGradeFk={originalGradeFk} routeId={routeId} />
        </View>
      </SafeAreaView>
      {/* As wide as the screen. */}
      <RouteMedia onLoading={setMediaLoading} routeId={routeId} settled={!ascentsLoading} />
      {/* Not before all above is in its place: it would slide there while the page loads. */}
      {!ascentsLoading && !mediaLoading && (
        <Animated.View layout={spring}>
          <SafeAreaView edges={['left', 'right']}>
            <View style={COLUMN}>
              <PageFoot subject={{ id: routeId, type: 'routes' }} />
            </View>
          </SafeAreaView>
        </Animated.View>
      )}
    </View>
  )
}
