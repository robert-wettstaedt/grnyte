import { Button, Text, useColorScheme, View } from 'react-native'
import { openDirections } from '../../handoff/open'
import type { Place } from '../../map/markers/places/places'
import { m } from '../../paraglide/messages'

export const SHEET = 200

interface Props {
  /** Points at the bottom that the tab bar covers. */
  bottom: number
  onClose: () => void
  onShow: () => void
  place: Place
}

/** Temporary: a stand-in for the sheet of an open place, until #1272 builds it. */
export function PlaceSheet({ bottom, onClose, onShow, place }: Props) {
  const dark = useColorScheme() === 'dark'
  return (
    <View
      style={{
        backgroundColor: dark ? '#1e293b' : '#ffffff',
        bottom: 0,
        gap: 8,
        height: SHEET + bottom,
        left: 0,
        padding: 16,
        position: 'absolute',
        right: 0,
      }}
      testID="placeSheet"
    >
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        style={{ color: dark ? '#f1f5f9' : '#1f2937', fontSize: 20, fontWeight: '600' }}
      >
        {place.name}
      </Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        <Button onPress={onShow} testID="showOnMap" title={m.map_showOnMap()} />
        <Button
          onPress={() => openDirections({ lat: place.at[1], long: place.at[0] })}
          testID="directions"
          title={m.common_directions()}
        />
        <Button onPress={onClose} testID="closePlace" title={m.common_close()} />
      </View>
    </View>
  )
}
