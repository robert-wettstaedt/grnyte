import type { ReactionChip } from '@grnyte/shared/entities/feed/reaction/chips'
import { FlatList, Platform, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { m } from '../../paraglide/messages'
import { UserRow } from '../../profile/UserRow'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { Sheet } from '../../ui/sheet/Sheet'
import { peopleOf } from './rules'

interface Props {
  /** The reactions as they were when the sheet opened. */
  held: readonly ReactionChip[]
  /** The reactions as they are now. */
  live: readonly ReactionChip[]
  onClose: () => void
  open: boolean
}

/** As many as a phone on its side has room for, unless the text is large. More of them scroll. */
const FEW = 3

/** Everyone who reacted, with their emoji at the end of the row. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function Reactors({ held, live, onClose, open }: Props) {
  const { bottom } = useSafeAreaInsets()
  const { fontScale } = useWindowDimensions()
  const people = peopleOf(live.length > 0 ? live : held)
  // As it was on opening: one more person would replace the open sheet by one of the other kind.
  const few = peopleOf(held).length <= FEW && fontScale <= LARGE_TEXT
  return (
    <Sheet onClose={onClose} open={open} tall={!few} title={m.reactions_people()}>
      {few ? (
        // An iPad's sheet ends right below its content.
        <View style={{ paddingBottom: 8 }}>
          {people.map(({ emoji, name }, index) => (
            <UserRow key={index} name={name} trailing={emoji} />
          ))}
        </View>
      ) : (
        <FlatList
          // Android's sheet keeps clear of the bar by itself.
          contentContainerStyle={{ paddingBottom: Platform.OS === 'ios' ? bottom : 0 }}
          data={people}
          keyExtractor={(_, index) => String(index)}
          nestedScrollEnabled
          renderItem={({ item }) => <UserRow name={item.name} trailing={item.emoji} />}
        />
      )}
    </Sheet>
  )
}
