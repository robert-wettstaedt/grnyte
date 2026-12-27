import { useHeaderHeight } from 'expo-router/react-navigation'
import { useState } from 'react'
import { Platform, PlatformColor, ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../theme/useTheme'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { FormBar } from '../actions/FormBar'

/** In place of a form that cannot be shown: its row is gone, or the reader may not change it. */
export function FormNotice({
  description,
  heading,
  icon,
  onCancel,
  title,
}: Pick<ContentNoticeProps, 'description' | 'icon'> & {
  /** What the notice says first. */
  heading: string
  onCancel: () => void
  /** The form's own, in its bar. */
  title: string
}) {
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
        <ContentNotice announce description={description} icon={icon} title={heading} />
      </ScrollView>
      <FormBar onCancel={onCancel} title={title} />
    </>
  )
}
