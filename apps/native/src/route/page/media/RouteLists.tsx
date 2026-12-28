import { useState } from 'react'
import { View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { COLUMN } from '../../../ui/column'
import { RouteAscents } from '../ascents/RouteAscents'
import { RouteMedia } from './RouteMedia'

interface Props {
  originalGradeFk: number | undefined
  routeId: number
}

/** What people added to a route. In one view, so that the photos slide with what opens here and not with the page above. */
export function RouteLists({ originalGradeFk, routeId }: Props) {
  const [loading, setLoading] = useState(true)
  return (
    <View>
      <SafeAreaView edges={['left', 'right']}>
        <View style={COLUMN}>
          <RouteAscents onLoading={setLoading} originalGradeFk={originalGradeFk} routeId={routeId} />
        </View>
      </SafeAreaView>
      {/* As wide as the screen. */}
      <RouteMedia routeId={routeId} settled={!loading} />
    </View>
  )
}
