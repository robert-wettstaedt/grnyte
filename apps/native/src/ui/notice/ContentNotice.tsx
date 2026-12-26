import { ContentUnavailableView, Host } from '@expo/ui/swift-ui'
import type { SFSymbol } from 'expo-symbols'
import Animated from 'react-native-reanimated'
import { FormButton } from '../../forms/actions/FormButton'
import { nativeIcon } from '../../icons/nativeIcon'
import { useTheme } from '../../theme/useTheme'
import { useLayoutMotion } from '../motion/useLayoutMotion'
import type { ContentNoticeProps } from './props'
import { useSpoken } from './useSpoken'

/** What a page shows in place of content it does not have, in the middle of the room the page gives it (`README.md`). */
export function ContentNotice({ action, announce = false, description, icon, testID, title }: ContentNoticeProps) {
  const { tint } = useTheme()
  const { fadeIn } = useLayoutMotion()
  useSpoken(title == null ? description : `${title}. ${description}`, announce)
  return (
    <Animated.View
      entering={fadeIn}
      style={{ alignSelf: 'center', flexGrow: 1, justifyContent: 'center', maxWidth: 480, width: '100%' }}
      testID={testID}
    >
      {/* Without `ignoreSafeArea` the content moves down inside its host while it scrolls under a bar. */}
      <Host ignoreSafeArea="all" matchContents={{ vertical: true }} seedColor={tint}>
        <ContentUnavailableView
          actions={action && <FormButton inline outlined testID="noticeAction" {...action} />}
          description={description}
          systemImage={nativeIcon(icon) as SFSymbol}
          title={title}
        />
      </Host>
    </Animated.View>
  )
}
