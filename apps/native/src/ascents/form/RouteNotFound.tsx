import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState } from 'react'
import { Platform, PlatformColor, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { FormBar } from '../../forms/actions/FormBar'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { ContentNotice } from '../../ui/notice/ContentNotice'

/** In place of the form when its route is gone. */
export function RouteNotFound({ onCancel }: { onCancel: () => void }) {
  const { background } = useTheme()
  const { bottom } = useSafeAreaInsets()
  const header = useHeaderHeight()
  const [height, setHeight] = useState(0)
  return (
    <>
      <ScrollView
        alwaysBounceVertical={false}
        // As high as what shows of it, so the notice stands in the middle. On iOS `flexGrow` would count the bars in.
        contentContainerStyle={
          Platform.OS === 'ios' ? { minHeight: height - header - bottom } : { flexGrow: 1, paddingBottom: bottom }
        }
        contentInsetAdjustmentBehavior="automatic"
        onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
        // The form's own background, as in `FormBody`.
        style={{
          backgroundColor: Platform.OS === 'ios' ? PlatformColor('systemGroupedBackground') : background,
          flex: 1,
        }}
      >
        <ContentNotice announce description={m.error_gone_body()} icon="map-pin-x" title={m.routes_notFound()} />
      </ScrollView>
      <FormBar onCancel={onCancel} title={m.ascents_form_newTitle()} />
    </>
  )
}
