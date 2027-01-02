import { Platform, ScrollView } from 'react-native'
import { SafeAreaView, type Edge } from 'react-native-safe-area-context'
import { useGroupColors } from '../../../ui/group'
import { ContentNotice } from '../../../ui/notice/ContentNotice'
import type { ContentNoticeProps } from '../../../ui/notice/props'

interface Props {
  /** Read it out: the page is the one in front. */
  announce: boolean
  /** Room for what floats over the page's end. */
  bottom: number
  notice: ContentNoticeProps
}

/** On iOS nothing else keeps a notice clear of the bars: the system insets only a tab's first list. */
const EDGES: Edge[] = Platform.OS === 'ios' ? ['bottom', 'left', 'right', 'top'] : ['left', 'right']

/** What a list's page shows in place of its rows. */
export function ListNotice({ announce, bottom, notice }: Props) {
  const { page } = useGroupColors()
  return (
    <SafeAreaView edges={EDGES} style={{ backgroundColor: page, flex: 1 }}>
      {/* Scrolls, so "Retry" stays in reach in large text on a low screen. */}
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: bottom }}>
        <ContentNotice {...notice} announce={announce} testID="listNotice" />
      </ScrollView>
    </SafeAreaView>
  )
}
