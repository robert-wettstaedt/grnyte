import { Platform, ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP, GROUP_HEADING, useGroupColors, useSheetGroupColors } from '../../ui/group'
import { Sheet } from '../../ui/sheet/Sheet'
import type { Changed } from './changed'
import { ChangeRow } from './ChangeRow'
import type { ChangeReader } from './values'

interface Props {
  changed: readonly Changed[]
  onClose: () => void
  open: boolean
  reader: ChangeReader
}

/** What the edits of an entry changed, below the name of what each is about. */
export function ChangesSheet({ changed, onClose, open, reader }: Props) {
  const { bottom } = useSafeAreaInsets()
  const { heading } = useGroupColors()
  const { group, line } = useSheetGroupColors()
  return (
    <Sheet grouped onClose={onClose} open={open} tall title={m.events_changesTitle()}>
      <ScrollView
        // Android's sheet keeps clear of the bar by itself.
        contentContainerStyle={{ gap: 24, paddingBottom: 16 + (Platform.OS === 'ios' ? bottom : 0), paddingTop: 8 }}
        nestedScrollEnabled
      >
        {changed.map(({ key, lines, name }) => (
          <View key={key}>
            <ThemedText accessibilityRole="header" style={[GROUP_HEADING, styles.heading, { color: heading }]}>
              {name ?? m.common_unnamed()}
            </ThemedText>
            {lines.map((edited, index) => (
              <ChangeRow
                edited={edited}
                first={index === 0}
                ground={group}
                key={`${edited.id}:${edited.columnName}`}
                last={index === lines.length - 1}
                line={line}
                reader={reader}
              />
            ))}
          </View>
        ))}
      </ScrollView>
    </Sheet>
  )
}

const styles = StyleSheet.create({
  heading: { paddingBottom: 8, paddingHorizontal: GROUP.margin + GROUP.padding },
})
