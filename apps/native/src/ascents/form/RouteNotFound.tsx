import { Platform, PlatformColor, View } from 'react-native'
import { FormBar } from '../../forms/actions/FormBar'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { ContentNotice } from '../../ui/notice/ContentNotice'

/** In place of the form when its route is gone. */
export function RouteNotFound({ onCancel }: { onCancel: () => void }) {
  const { background } = useTheme()
  const title = m.routes_notFound()
  return (
    <>
      <View
        // The form's own background, as in `FormBody`.
        style={{
          backgroundColor: Platform.OS === 'ios' ? PlatformColor('systemGroupedBackground') : background,
          flex: 1,
        }}
      >
        <ContentNotice announce description={m.error_gone_body()} icon="map-pin-x" title={title} />
      </View>
      <FormBar onCancel={onCancel} title={title} />
    </>
  )
}
