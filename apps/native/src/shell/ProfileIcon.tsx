import type { SymbolViewProps } from 'expo-symbols'
import { Text, View } from 'react-native'
import { BarSymbol } from './BarSymbol'
import { initials } from './tabs'

type Props = { color: string; name?: string; symbol: SymbolViewProps['name'] }

/** The person's initials, and `symbol` until their name has synced. */
export function ProfileIcon({ color, name, symbol }: Props) {
  const letters = initials(name ?? '')
  if (letters === '') return <BarSymbol color={color} symbol={symbol} />
  return (
    <View
      style={{
        alignItems: 'center',
        borderColor: color,
        borderRadius: 12,
        borderWidth: 1.5,
        height: 24,
        justifyContent: 'center',
        width: 24,
      }}
    >
      {/* An icon, so it keeps its size when the system text grows. */}
      <Text allowFontScaling={false} style={{ color, fontSize: 11, fontWeight: '700' }}>
        {letters}
      </Text>
    </View>
  )
}
